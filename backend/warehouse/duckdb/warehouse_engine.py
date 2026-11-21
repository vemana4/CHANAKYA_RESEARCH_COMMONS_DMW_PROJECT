import os
import duckdb
import pandas as pd
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from app.config import settings

class WarehouseEngine:
    """Analytical lakehouse warehouse engine leveraging DuckDB and Parquet columnar storage."""
    
    def __init__(self, db_path: Optional[str] = None):
        self.db_path = db_path or settings.DUCKDB_PATH
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self.conn = duckdb.connect(self.db_path)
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

    def sync_from_repository(self, db_repo):
        """Synchronize operational entities into analytical dimension tables."""
        # Departments
        departments = [
            (1, "dept-cse", "School of Mathematics, Science & Technology", "Computer Science & Engineering"),
            (2, "dept-bio", "School of Biosciences", "Bioinformatics & Computational Biology"),
            (3, "dept-hss", "School of Humanities, Social Sciences & Education", "Public Policy, Governance & Law"),
            (4, "dept-iks", "School of Indian Knowledge Systems", "Vedic Epistemology & Sanskrit NLP"),
            (5, "dept-mgmt", "School of Commerce & Management", "Economics & Financial Engineering"),
            (6, "dept-arts", "School of Arts & Design", "Cognitive Science & Human-AI Interaction")
        ]
        self.conn.execute("DELETE FROM dim_department;")
        for dept in departments:
            self.conn.execute(
                "INSERT INTO dim_department VALUES (?, ?, ?, ?)",
                (dept[0], dept[1], dept[3], dept[2])
            )

        # Users
        self.conn.execute("DELETE FROM dim_user;")
        idx = 1
        for u_id, u in db_repo.users.items():
            profile = db_repo.profiles.get(u_id, {})
            self.conn.execute(
                "INSERT INTO dim_user VALUES (?, ?, ?, ?, ?)",
                (idx, u_id, profile.get("name", u.get("name", "Member")), u.get("role", "student"), profile.get("department", "CSE"))
            )
            idx += 1

        # Papers
        self.conn.execute("DELETE FROM dim_paper;")
        pidx = 1
        for p_id, p in db_repo.papers.items():
            self.conn.execute(
                "INSERT INTO dim_paper VALUES (?, ?, ?, ?, ?, ?)",
                (pidx, p_id, p.get("title", ""), int(p.get("year", 2026)), p.get("primary_source", "arXiv"), int(p.get("citation_count", 0)))
            )
            pidx += 1

    def record_activity_event(self, event_type: str, user_id: str, dept_id: str, paper_id: str = "", topic: str = ""):
        """Stream an operational activity into fact_research_activity."""
        act_key = f"act-{datetime.now(timezone.utc).timestamp()}-{user_id[:5]}"
        now = datetime.now(timezone.utc)
        self.conn.execute("""
            INSERT INTO fact_research_activity VALUES (?, ?, ?, ?, ?, ?, ?, 1)
        """, (act_key, user_id, dept_id, paper_id, topic, event_type, now))

    # Analytical Mart Queries
    def get_department_rankings(self) -> List[Dict[str, Any]]:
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
        df = self.conn.execute(query).df()
        return df.to_dict(orient="records")

    def get_top_topics_mart(self, limit: int = 10) -> List[Dict[str, Any]]:
        query = f"""
            SELECT 
                topic_name,
                COUNT(*) as engagement_volume,
                COUNT(DISTINCT user_id) as unique_researchers
            FROM fact_research_activity
            WHERE topic_name IS NOT NULL AND topic_name != ''
            GROUP BY topic_name
            ORDER BY engagement_volume DESC
            LIMIT {limit};
        """
        df = self.conn.execute(query).df()
        return df.to_dict(orient="records")

    def get_cross_department_collaboration_matrix(self) -> List[Dict[str, Any]]:
        """Calculate weighted department co-occurrence and collaboration score."""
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
        df = self.conn.execute(query).df()
        return df.to_dict(orient="records")

    def export_analytics_csv(self) -> str:
        """Export comprehensive institutional research metrics to CSV."""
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
        df = self.conn.execute(query).df()
        return df.to_csv(index=False)

# Singleton Warehouse instance
warehouse = WarehouseEngine()
