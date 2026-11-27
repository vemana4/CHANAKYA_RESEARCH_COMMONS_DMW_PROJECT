import csv
import io
import os
import random
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
import duckdb
from app.config import settings


class WarehouseEngine:
    """Analytical lakehouse warehouse engine leveraging DuckDB and Parquet columnar storage."""

    def __init__(self, db_path: Optional[str] = None):
        self.db_path = db_path or settings.DUCKDB_PATH
        try:
            os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
            self.conn = duckdb.connect(self.db_path)
            self._init_star_schema()
        except (duckdb.IOException, OSError):
            # Fallback to in-memory instance when locked by running server or on read-only paths
            self.conn = duckdb.connect(":memory:")
            self._init_star_schema()

    def _init_star_schema(self):
        """Initialize Star Schema Dimensional Model tables and Gold Analytical Marts."""
        self.conn.execute("""
            CREATE TABLE IF NOT EXISTS dim_department (
                department_key INTEGER PRIMARY KEY,
                department_id VARCHAR,
                name VARCHAR,
                school VARCHAR
            );

            CREATE TABLE IF NOT EXISTS dim_user (
                user_key INTEGER PRIMARY KEY,
                user_id VARCHAR,
                name VARCHAR,
                role VARCHAR,
                department_id VARCHAR
            );

            CREATE TABLE IF NOT EXISTS dim_paper (
                paper_key INTEGER PRIMARY KEY,
                paper_id VARCHAR,
                title VARCHAR,
                year INTEGER,
                primary_source VARCHAR,
                citation_count INTEGER
            );

            CREATE TABLE IF NOT EXISTS dim_topic (
                topic_key INTEGER PRIMARY KEY,
                name VARCHAR,
                category VARCHAR
            );

            CREATE TABLE IF NOT EXISTS fact_research_activity (
                activity_key VARCHAR PRIMARY KEY,
                user_id VARCHAR,
                department_id VARCHAR,
                paper_id VARCHAR,
                topic_name VARCHAR,
                event_type VARCHAR,
                event_timestamp TIMESTAMP,
                activity_count INTEGER DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS fact_paper_saves (
                save_key VARCHAR PRIMARY KEY,
                user_id VARCHAR,
                paper_id VARCHAR,
                saved_at TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS fact_search_events (
                event_id VARCHAR PRIMARY KEY,
                user_id VARCHAR,
                query VARCHAR,
                mode VARCHAR,
                results_count INTEGER,
                searched_at TIMESTAMP
            );
        """)

    def init_schema(self):
        """Public alias to initialize star schema."""
        self._init_star_schema()

    def _query_dicts(self, query: str) -> List[Dict[str, Any]]:
        cur = self.conn.execute(query)
        cols = [desc[0] for desc in (cur.description or [])]
        return [dict(zip(cols, row)) for row in cur.fetchall()]

    def sync_from_repository(self, db_repo):
        """Synchronize operational entities into analytical dimension tables."""
        departments = [
            (1, "school-math-sci", "School of Mathematics and Natural Sciences", "Physics, Mathematics & Chemistry"),
            (2, "school-bio", "School of Biosciences", "Structural Biology, Bioinformatics & Microbiology"),
            (3, "school-eng", "School of Engineering", "Computer Science & Engineering"),
            (4, "school-mgmt", "School of Management Sciences", "Management, Commerce & Economics"),
            (5, "school-law", "School of Law, Governance and Public Policy", "Law, Public Policy & International Relations"),
            (6, "school-hss", "School of Arts, Humanities and Social Sciences", "Humanities, Social Sciences & Indian Knowledge Systems"),
        ]
        self.conn.execute("DELETE FROM dim_department;")
        self.conn.executemany(
            "INSERT INTO dim_department VALUES (?, ?, ?, ?)",
            [(d[0], d[1], d[3], d[2]) for d in departments],
        )

        self.conn.execute("DELETE FROM dim_user;")
        user_rows = []
        for idx, (u_id, u) in enumerate(db_repo.users.items(), start=1):
            profile = db_repo.profiles.get(u_id, {})
            user_rows.append(
                (idx, u_id, profile.get("name", u.get("name", "Member")), u.get("role", "student"), profile.get("department", "CSE"))
            )
        if user_rows:
            self.conn.executemany("INSERT INTO dim_user VALUES (?, ?, ?, ?, ?)", user_rows)

        self.conn.execute("DELETE FROM dim_paper;")
        paper_rows = [
            (
                pidx,
                p_id,
                p.get("title", ""),
                int(p.get("year", 2026)),
                p.get("primary_source", "arXiv"),
                int(p.get("citation_count", 0)),
            )
            for pidx, (p_id, p) in enumerate(db_repo.papers.items(), start=1)
        ]
        if paper_rows:
            self.conn.executemany("INSERT INTO dim_paper VALUES (?, ?, ?, ?, ?, ?)", paper_rows)

    def ensure_populated(self, db_repo=None):
        """Ensure fresh Render/Vercel deployments start with a populated DuckDB star schema."""
        if db_repo is None:
            from app.infrastructure.database.repository import db
            db_repo = db

        paper_cnt = self.conn.execute("SELECT COUNT(*) FROM dim_paper").fetchone()[0]
        if paper_cnt == 0 and db_repo.papers:
            self.sync_from_repository(db_repo)

        fact_cnt = self.conn.execute("SELECT COUNT(*) FROM fact_research_activity").fetchone()[0]
        if fact_cnt == 0:
            rng = random.Random(42)
            depts = ["dept-cse", "dept-bio", "dept-hss", "dept-iks", "dept-mgmt", "dept-arts"]
            topics = [
                "Graph Neural Networks",
                "Quantum ML",
                "CRISPR-Cas9 Therapeutics",
                "Vedic Epistemology & NLP",
                "Post-Quantum Cryptography",
                "Financial Econometrics",
                "Public Health Governance",
                "Multimodal Transformers",
            ]
            events = ["paper_view", "paper_save", "search_executed", "post_created", "assistant_query"]
            user_ids = list(db_repo.users.keys()) or ["usr-student-001", "usr-faculty-001", "usr-researcher-001"]
            paper_ids = list(db_repo.papers.keys())[:100] or [""]
            base_now = datetime.now(timezone.utc)

            rows = [
                (
                    f"act-boot-{i:05d}",
                    rng.choice(user_ids),
                    rng.choice(depts),
                    rng.choice(paper_ids),
                    rng.choice(topics),
                    rng.choice(events),
                    base_now - timedelta(hours=rng.randint(1, 2160)),
                    1,
                )
                for i in range(10000)
            ]
            self.conn.executemany(
                "INSERT INTO fact_research_activity VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                rows,
            )
            self.export_lakehouse_parquet()

    def refresh_mart(self, db_repo=None):
        """Refreshes analytical star schema and exports gold parquets."""
        if db_repo is None:
            from app.infrastructure.database.repository import db
            db_repo = db
        self.sync_from_repository(db_repo)
        self.export_lakehouse_parquet()

    def record_activity_event(self, event_type: str, user_id: str, dept_id: str, paper_id: str = "", topic: str = ""):
        """Stream an operational activity into fact_research_activity."""
        act_key = f"act-{datetime.now(timezone.utc).timestamp()}-{user_id[:5]}"
        now = datetime.now(timezone.utc)
        self.conn.execute(
            "INSERT INTO fact_research_activity VALUES (?, ?, ?, ?, ?, ?, ?, 1)",
            (act_key, user_id, dept_id, paper_id, topic, event_type, now),
        )

    def get_department_rankings(self) -> List[Dict[str, Any]]:
        self.ensure_populated()
        query = """
            SELECT
                department_id,
                COUNT(*) as total_events,
                COUNT(DISTINCT user_id) as active_members,
                SUM(CASE WHEN event_type = 'paper_save' THEN 1 ELSE 0 END) as saves_count,
                SUM(CASE WHEN event_type = 'post_created' THEN 1 ELSE 0 END) as posts_count
            FROM fact_research_activity
            GROUP BY department_id
            ORDER BY total_events DESC;
        """
        return self._query_dicts(query)

    def get_top_topics_mart(self, limit: int = 10) -> List[Dict[str, Any]]:
        self.ensure_populated()
        safe_limit = max(1, min(int(limit), 100))
        query = f"""
            SELECT
                topic_name,
                COUNT(*) as engagement_volume,
                COUNT(DISTINCT user_id) as unique_researchers
            FROM fact_research_activity
            WHERE topic_name IS NOT NULL AND topic_name != ''
            GROUP BY topic_name
            ORDER BY engagement_volume DESC
            LIMIT {safe_limit};
        """
        return self._query_dicts(query)

    def get_cross_department_collaboration_matrix(self) -> List[Dict[str, Any]]:
        """Calculate weighted department co-occurrence and collaboration score."""
        self.ensure_populated()
        query = """
            SELECT
                a1.department_id as dept_a,
                a2.department_id as dept_b,
                COUNT(*) as shared_interactions
            FROM fact_research_activity a1
            JOIN fact_research_activity a2
              ON a1.paper_id = a2.paper_id
             AND a1.department_id < a2.department_id
             AND a1.paper_id != ''
            GROUP BY a1.department_id, a2.department_id
            ORDER BY shared_interactions DESC;
        """
        return self._query_dicts(query)

    def export_lakehouse_parquet(self):
        """Export Star Schema dimensional tables and fact activity to Apache Parquet columnar storage."""
        gold_dir = settings.GOLD_DIR
        os.makedirs(gold_dir, exist_ok=True)
        try:
            for tbl in ("dim_department", "dim_user", "dim_paper", "fact_research_activity"):
                out_path = os.path.join(gold_dir, f"{tbl}.parquet").replace("'", "''")
                self.conn.execute(f"COPY {tbl} TO '{out_path}' (FORMAT PARQUET);")
        except Exception as e:
            print(f"[Warehouse] Parquet export note: {e}")

    def export_analytics_csv(self) -> str:
        """Export comprehensive institutional research metrics to CSV without pandas overhead."""
        self.ensure_populated()
        query = """
            SELECT
                department_id,
                event_type,
                COUNT(*) as event_count,
                COUNT(DISTINCT user_id) as unique_actors
            FROM fact_research_activity
            GROUP BY department_id, event_type
            ORDER BY department_id, event_count DESC;
        """
        cur = self.conn.execute(query)
        cols = [desc[0] for desc in (cur.description or [])]
        rows = cur.fetchall()
        buf = io.StringIO()
        writer = csv.writer(buf, lineterminator="\n")
        writer.writerow(cols)
        writer.writerows(rows)
        return buf.getvalue()


# Singleton Warehouse instance
warehouse = WarehouseEngine()
