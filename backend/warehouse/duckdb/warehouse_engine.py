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
            (1, "dept-cse", "Computer Science & Engineering", "School of Engineering"),
            (2, "dept-bio", "Bioinformatics & Biosciences", "School of Biosciences"),
            (3, "dept-hss", "Public Policy, Governance & Law", "School of Law, Governance and Public Policy"),
            (4, "dept-iks", "Vedic Epistemology & Sanskrit NLP", "School of Arts, Humanities and Social Sciences"),
            (5, "dept-mgmt", "Economics & Management Sciences", "School of Management Sciences"),
            (6, "dept-arts", "Mathematics & Natural Sciences", "School of Mathematics and Natural Sciences"),
        ]
        self.conn.execute("DELETE FROM dim_department;")
        self.conn.executemany(
            "INSERT INTO dim_department VALUES (?, ?, ?, ?)",
            [(d[0], d[1], d[2], d[3]) for d in departments],
        )

        self.conn.execute("DELETE FROM dim_topic;")
        topic_catalog = [
            (1, "Graph Neural Networks", "Computer Science"),
            (2, "Quantum ML", "Mathematics & Physics"),
            (3, "CRISPR-Cas9 Therapeutics", "Biosciences"),
            (4, "Vedic Epistemology & NLP", "Humanities & IKS"),
            (5, "Post-Quantum Cryptography", "Cybersecurity"),
            (6, "Financial Econometrics", "Management Sciences"),
            (7, "Public Health Governance", "Law & Public Policy"),
            (8, "Multimodal Transformers", "Artificial Intelligence"),
        ]
        self.conn.executemany("INSERT INTO dim_topic VALUES (?, ?, ?)", topic_catalog)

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
                "Retrieval-Augmented Generation",
                "Vedic Epistemology & NLP",
                "CRISPR-Cas9 Therapeutics",
                "Graph Neural Networks",
                "Post-Quantum Cryptography",
                "Public Health Governance",
                "Sustainable Urban Modeling",
                "Quantum Machine Learning",
            ]
            events = ["paper_view", "paper_view", "paper_save", "paper_save", "search", "post_created"]
            user_ids = list(db_repo.users.keys()) or ["usr-student-001", "usr-faculty-001", "usr-researcher-001"]
            paper_ids = list(db_repo.papers.keys()) or [""]
            base_now = datetime.now(timezone.utc)

            rows = []
            save_rows = []
            search_rows = []
            for i in range(12000):
                uid = user_ids[i % len(user_ids)]
                dept = depts[i % len(depts)]
                pid = paper_ids[(i * 7) % len(paper_ids)]
                topic = topics[i % len(topics)]
                evt = events[i % len(events)]
                ts = (base_now - timedelta(hours=rng.randint(1, 4440))).replace(tzinfo=None)
                rows.append((f"act-boot-{i:05d}", uid, dept, pid, topic, evt, ts, 1))
                if evt == "paper_save":
                    save_rows.append((f"sav-boot-{i:05d}", uid, pid, ts))
                elif evt == "search":
                    search_rows.append((f"srch-boot-{i:05d}", uid, topic, "hybrid", 12, ts))

            self.conn.executemany(
                "INSERT INTO fact_research_activity VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                rows,
            )
            if save_rows:
                self.conn.executemany(
                    "INSERT OR IGNORE INTO fact_paper_saves VALUES (?, ?, ?, ?)",
                    save_rows,
                )
            if search_rows:
                self.conn.executemany(
                    "INSERT OR IGNORE INTO fact_search_events VALUES (?, ?, ?, ?, ?, ?)",
                    search_rows,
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
                f.department_id,
                COALESCE(d.name, f.department_id) as department_name,
                COALESCE(d.school, 'Chanakya University') as school,
                COUNT(*) as total_events,
                COUNT(DISTINCT f.user_id) as active_members,
                SUM(CASE WHEN f.event_type = 'paper_save' THEN 1 ELSE 0 END) as saves_count,
                SUM(CASE WHEN f.event_type = 'post_created' THEN 1 ELSE 0 END) as posts_count
            FROM fact_research_activity f
            LEFT JOIN dim_department d ON f.department_id = d.department_id
            GROUP BY f.department_id, d.name, d.school
            ORDER BY total_events DESC;
        """
        return self._query_dicts(query)

    def get_sliding_window_topic_trends(self, window_days: int = 30) -> List[Dict[str, Any]]:
        """Compute current vs preceding sliding-window activity per topic from fact_research_activity."""
        self.ensure_populated()
        days = max(1, min(int(window_days), 180))
        query = f"""
            WITH windowed AS (
                SELECT
                    topic_name,
                    SUM(CASE WHEN event_timestamp >= NOW() - INTERVAL '{days} DAY' THEN 1 ELSE 0 END) as current_count,
                    SUM(CASE WHEN event_timestamp < NOW() - INTERVAL '{days} DAY'
                              AND event_timestamp >= NOW() - INTERVAL '{days * 2} DAY' THEN 1 ELSE 0 END) as prev_count,
                    COUNT(DISTINCT user_id) as unique_researchers,
                    COUNT(DISTINCT department_id) as department_reach
                FROM fact_research_activity
                WHERE topic_name IS NOT NULL AND topic_name != ''
                GROUP BY topic_name
            )
            SELECT topic_name, current_count, prev_count, unique_researchers, department_reach
            FROM windowed
            ORDER BY current_count DESC, prev_count DESC;
        """
        return self._query_dicts(query)

    def get_analytics_drilldown(
        self,
        department_id: Optional[str] = None,
        topic_name: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Interactive OLAP drill-down: University -> Department -> Topic -> Member."""
        self.ensure_populated()
        if department_id and topic_name:
            rows = self.conn.execute(
                """
                SELECT
                    f.user_id,
                    COALESCE(u.name, f.user_id) as member_name,
                    COALESCE(u.role, 'member') as role,
                    COUNT(*) as interactions,
                    SUM(CASE WHEN f.event_type = 'paper_save' THEN 1 ELSE 0 END) as saves,
                    SUM(CASE WHEN f.event_type = 'post_created' THEN 1 ELSE 0 END) as posts
                FROM fact_research_activity f
                LEFT JOIN dim_user u ON f.user_id = u.user_id
                WHERE f.department_id = ? AND f.topic_name = ?
                GROUP BY f.user_id, u.name, u.role
                ORDER BY interactions DESC
                LIMIT 20;
                """,
                [department_id, topic_name],
            ).fetchall()
            return {
                "level": "member",
                "department_id": department_id,
                "topic_name": topic_name,
                "items": [
                    {
                        "user_id": r[0],
                        "name": r[1],
                        "role": r[2],
                        "interactions": int(r[3]),
                        "saves": int(r[4]),
                        "posts": int(r[5]),
                    }
                    for r in rows
                ],
            }

        if department_id:
            rows = self.conn.execute(
                """
                SELECT
                    topic_name,
                    COUNT(*) as interactions,
                    COUNT(DISTINCT user_id) as researchers
                FROM fact_research_activity
                WHERE department_id = ? AND topic_name != ''
                GROUP BY topic_name
                ORDER BY interactions DESC;
                """,
                [department_id],
            ).fetchall()
            return {
                "level": "topic",
                "department_id": department_id,
                "items": [
                    {"topic_name": r[0], "interactions": int(r[1]), "researchers": int(r[2])}
                    for r in rows
                ],
            }

        return {"level": "department", "items": self.get_department_rankings()}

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

    def get_trends_analytics(
        self,
        db_repo,
        window_days: int = 30,
        school: str = "All",
    ) -> Dict[str, Any]:
        """Compute executive DuckDB warehouse analytics for Research Trends & Activity."""
        self.ensure_populated(db_repo)
        days = max(1, min(int(window_days), 180))
        school_filter = None if not school or school == "All" else school

        anchor_row = self.conn.execute(
            "SELECT COALESCE(MAX(event_timestamp), NOW()) FROM fact_research_activity"
        ).fetchone()
        anchor_ts = anchor_row[0] if anchor_row else datetime.now(timezone.utc)
        curr_start = anchor_ts - timedelta(days=days)
        prev_start = anchor_ts - timedelta(days=days * 2)

        where_school = "AND COALESCE(d.school, '') = ?" if school_filter else ""
        school_params: List[Any] = [school_filter] if school_filter else []

        total_all_row = self.conn.execute(
            f"""
            SELECT COUNT(*)
            FROM fact_research_activity f
            LEFT JOIN dim_department d ON f.department_id = d.department_id
            WHERE 1=1 {where_school}
            """,
            school_params,
        ).fetchone()
        warehouse_total_events = int(total_all_row[0] if total_all_row else 0)

        curr_row = self.conn.execute(
            f"""
            SELECT
                COUNT(*) as total_events,
                COUNT(DISTINCT f.user_id) as active_scholars,
                COUNT(DISTINCT f.department_id) as department_count
            FROM fact_research_activity f
            LEFT JOIN dim_department d ON f.department_id = d.department_id
            WHERE f.event_timestamp >= ? {where_school}
            """,
            [curr_start, *school_params],
        ).fetchone()
        window_events = int(curr_row[0] if curr_row else 0)
        active_scholars = int(curr_row[1] if curr_row else 0)
        department_count = int(curr_row[2] if curr_row else 0)

        prev_row = self.conn.execute(
            f"""
            SELECT COUNT(*)
            FROM fact_research_activity f
            LEFT JOIN dim_department d ON f.department_id = d.department_id
            WHERE f.event_timestamp >= ? AND f.event_timestamp < ? {where_school}
            """,
            [prev_start, curr_start, *school_params],
        ).fetchone()
        prev_window_events = int(prev_row[0] if prev_row else 0)
        events_delta_pct = round(
            ((window_events - prev_window_events) / max(1, prev_window_events)) * 100.0, 1
        )

        # Time-series bucket granularity
        granularity = "day" if days <= 14 else ("week" if days <= 95 else "month")
        label_fmt = "%b %d" if granularity != "month" else "%b %Y"
        timeline_rows = self.conn.execute(
            f"""
            SELECT
                DATE_TRUNC('{granularity}', f.event_timestamp) as bucket,
                SUM(CASE WHEN f.event_type = 'paper_save' THEN 1 ELSE 0 END) as saves,
                SUM(CASE WHEN f.event_type = 'paper_view' THEN 1 ELSE 0 END) as views,
                SUM(CASE WHEN f.event_type = 'search' THEN 1 ELSE 0 END) as searches,
                SUM(CASE WHEN f.event_type = 'post_created' THEN 1 ELSE 0 END) as posts,
                COUNT(*) as total
            FROM fact_research_activity f
            LEFT JOIN dim_department d ON f.department_id = d.department_id
            WHERE f.event_timestamp >= ? {where_school}
            GROUP BY 1
            ORDER BY 1 ASC
            """,
            [curr_start, *school_params],
        ).fetchall()
        timeline = [
            {
                "bucket": r[0].isoformat() if hasattr(r[0], "isoformat") else str(r[0]),
                "label": r[0].strftime(label_fmt) if hasattr(r[0], "strftime") else str(r[0]),
                "saves": int(r[1] or 0),
                "views": int(r[2] or 0),
                "searches": int(r[3] or 0),
                "posts": int(r[4] or 0),
                "total": int(r[5] or 0),
            }
            for r in timeline_rows
        ]

        # Event Mix inside current window
        mix_rows = self.conn.execute(
            f"""
            SELECT
                f.event_type,
                COUNT(*) as cnt
            FROM fact_research_activity f
            LEFT JOIN dim_department d ON f.department_id = d.department_id
            WHERE f.event_timestamp >= ? {where_school}
            GROUP BY f.event_type
            """,
            [curr_start, *school_params],
        ).fetchall()
        mix_map = {r[0]: int(r[1] or 0) for r in mix_rows}
        activity_mix = [
            {"key": "paper_save", "name": "Paper Saves", "value": mix_map.get("paper_save", 0), "color": "#002561"},
            {"key": "paper_view", "name": "Paper Views", "value": mix_map.get("paper_view", 0), "color": "#1F56AE"},
            {"key": "search", "name": "Search Queries", "value": mix_map.get("search", 0), "color": "#B89453"},
            {"key": "post_created", "name": "Discussions", "value": mix_map.get("post_created", 0), "color": "#10B981"},
        ]

        # School & Department Rankings inside current window
        dept_rows = self.conn.execute(
            f"""
            SELECT
                f.department_id,
                COALESCE(d.name, f.department_id) as department_name,
                COALESCE(d.school, 'Chanakya University') as school,
                COUNT(*) as total_events,
                COUNT(DISTINCT f.user_id) as active_members,
                SUM(CASE WHEN f.event_type = 'paper_save' THEN 1 ELSE 0 END) as saves_count,
                SUM(CASE WHEN f.event_type = 'paper_view' THEN 1 ELSE 0 END) as views_count,
                SUM(CASE WHEN f.event_type = 'search' THEN 1 ELSE 0 END) as searches_count,
                SUM(CASE WHEN f.event_type = 'post_created' THEN 1 ELSE 0 END) as posts_count
            FROM fact_research_activity f
            LEFT JOIN dim_department d ON f.department_id = d.department_id
            WHERE f.event_timestamp >= ? {where_school}
            GROUP BY f.department_id, d.name, d.school
            ORDER BY total_events DESC
            """,
            [curr_start, *school_params],
        ).fetchall()
        max_dept_events = max([int(r[3] or 0) for r in dept_rows] or [1])
        department_rankings = [
            {
                "department_id": r[0],
                "department_name": r[1],
                "school": r[2],
                "total_events": int(r[3] or 0),
                "active_members": int(r[4] or 0),
                "saves_count": int(r[5] or 0),
                "views_count": int(r[6] or 0),
                "searches_count": int(r[7] or 0),
                "posts_count": int(r[8] or 0),
                "engagement_index": max(12, min(100, round((int(r[3] or 0) / max_dept_events) * 100))),
            }
            for r in dept_rows
        ]

        # Cross-Department Collaboration Pairs
        collab_rows = self.conn.execute(
            f"""
            SELECT
                a1.department_id as dept_a,
                COALESCE(d1.name, a1.department_id) as dept_a_name,
                COALESCE(d1.school, 'Chanakya University') as school_a,
                a2.department_id as dept_b,
                COALESCE(d2.name, a2.department_id) as dept_b_name,
                COALESCE(d2.school, 'Chanakya University') as school_b,
                COUNT(*) as shared_interactions
            FROM fact_research_activity a1
            JOIN fact_research_activity a2
              ON a1.paper_id = a2.paper_id
             AND a1.department_id < a2.department_id
             AND a1.paper_id != ''
            LEFT JOIN dim_department d1 ON a1.department_id = d1.department_id
            LEFT JOIN dim_department d2 ON a2.department_id = d2.department_id
            WHERE a1.event_timestamp >= ?
            {"AND (COALESCE(d1.school, '') = ? OR COALESCE(d2.school, '') = ?)" if school_filter else ""}
            GROUP BY 1, 2, 3, 4, 5, 6
            ORDER BY shared_interactions DESC
            LIMIT 6
            """,
            [curr_start, *( [school_filter, school_filter] if school_filter else [] )],
        ).fetchall()
        collaboration_pairs = [
            {
                "dept_a": r[0],
                "dept_a_name": r[1],
                "school_a": r[2],
                "dept_b": r[3],
                "dept_b_name": r[4],
                "school_b": r[5],
                "shared_interactions": int(r[6] or 0),
            }
            for r in collab_rows
        ]

        # Top Active Contributors in window
        top_user_rows = self.conn.execute(
            f"""
            SELECT
                f.user_id,
                COUNT(*) as interactions,
                SUM(CASE WHEN f.event_type = 'paper_save' THEN 1 ELSE 0 END) as saves,
                SUM(CASE WHEN f.event_type = 'post_created' THEN 1 ELSE 0 END) as posts
            FROM fact_research_activity f
            LEFT JOIN dim_department d ON f.department_id = d.department_id
            WHERE f.event_timestamp >= ? {where_school}
            GROUP BY f.user_id
            ORDER BY interactions DESC
            LIMIT 8
            """,
            [curr_start, *school_params],
        ).fetchall()
        top_contributors = []
        for uid, inter, saves, posts in top_user_rows:
            prof = db_repo.profiles.get(uid, {})
            u = db_repo.users.get(uid, {})
            if not u and not prof:
                continue
            top_contributors.append({
                "id": uid,
                "name": prof.get("name") or u.get("name") or uid,
                "role": u.get("role", "member"),
                "department": prof.get("department", "Chanakya University"),
                "school": prof.get("school", "Chanakya University"),
                "avatar": prof.get("avatar_url") or "",
                "interactions": int(inter or 0),
                "saves": int(saves or 0),
                "posts": int(posts or 0),
            })

        # Paper Corpus Statistics (filtered by school if specified)
        matching_papers = [
            p for p in db_repo.papers.values()
            if not school_filter or school_filter.lower() in str(p.get("school", "")).lower()
        ]
        papers_count = len(matching_papers)
        total_citations = sum(int(p.get("citation_count") or 0) for p in matching_papers)
        avg_citations = round(total_citations / max(1, papers_count), 1)
        oa_count = sum(1 for p in matching_papers if p.get("is_open_access") or p.get("pdf_url"))
        open_access_pct = round((oa_count / max(1, papers_count)) * 100.0, 1)

        source_counts: Dict[str, int] = {}
        year_counts: Dict[int, Dict[str, int]] = {}
        for p in matching_papers:
            src = p.get("primary_source") or "arXiv"
            source_counts[src] = source_counts.get(src, 0) + 1
            try:
                yr = int(p.get("year") or 2025)
            except (TypeError, ValueError):
                yr = 2025
            if 2019 <= yr <= 2027:
                entry = year_counts.setdefault(yr, {"year": yr, "papers": 0, "citations": 0})
                entry["papers"] += 1
                entry["citations"] += int(p.get("citation_count") or 0)

        publication_sources = [
            {"source": k, "count": v}
            for k, v in sorted(source_counts.items(), key=lambda x: x[1], reverse=True)[:6]
        ]
        publication_years = [year_counts[yr] for yr in sorted(year_counts.keys())]

        return {
            "summary": {
                "window_days": days,
                "school": school_filter or "All",
                "warehouse_total_events": warehouse_total_events,
                "window_events": window_events,
                "prev_window_events": prev_window_events,
                "events_delta_pct": events_delta_pct,
                "active_scholars": active_scholars,
                "total_scholars": len(db_repo.users),
                "department_count": department_count,
                "papers_count": papers_count,
                "total_citations": total_citations,
                "avg_citations": avg_citations,
                "open_access_pct": open_access_pct,
            },
            "timeline": timeline,
            "activity_mix": activity_mix,
            "department_rankings": department_rankings,
            "collaboration_pairs": collaboration_pairs,
            "top_contributors": top_contributors[:6],
            "publication_sources": publication_sources,
            "publication_years": publication_years,
        }

    def export_lakehouse_parquet(self):
        """Export Star Schema dimensional tables and fact activity to Apache Parquet columnar storage."""
        gold_dir = settings.GOLD_DIR
        os.makedirs(gold_dir, exist_ok=True)
        try:
            for tbl in (
                "dim_department",
                "dim_user",
                "dim_paper",
                "fact_research_activity",
                "fact_paper_saves",
                "fact_search_events",
            ):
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
