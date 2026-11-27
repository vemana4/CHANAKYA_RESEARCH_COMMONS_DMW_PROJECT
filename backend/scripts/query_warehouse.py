#!/usr/bin/env python3
"""
Interactive or one-shot DuckDB SQL query runner for Chanakya Analytics Warehouse.
Usage:
    backend/.venv/bin/python3 backend/scripts/query_warehouse.py [optional SQL query]
"""

import sys
import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BASE_DIR, "data", "warehouse.duckdb")

sys.path.insert(0, BASE_DIR)
from warehouse.duckdb.warehouse_engine import warehouse

def run_query(sql: str):
    print(f"\n--- Running DuckDB Query ---")
    print(f"SQL: {sql}\n")
    df = warehouse.conn.execute(sql).df()
    print(df.to_string(index=False))
    print(f"\n({len(df)} rows returned)")

def show_summary():
    print("=" * 60)
    print("CHANAKYA RESEARCH COMMONS - DUCKDB OLAP WAREHOUSE")
    print(f"Database File: {DB_PATH}")
    print("=" * 60)
    
    tables_df = warehouse.conn.execute("SHOW TABLES;").df()
    table_names = tables_df['name'].tolist()
    print(f"\nFound {len(table_names)} tables in warehouse:\n")
    
    for t in table_names:
        count = warehouse.conn.execute(f"SELECT COUNT(*) as count FROM {t};").df()['count'][0]
        print(f"  • {t.ljust(30)} : {count:,} rows")
        
    print("\nSample: Top 5 Departments by Research Activity Events:")
    top_dept = warehouse.conn.execute("""
        SELECT 
            d.name AS department_name,
            COUNT(f.activity_key) AS total_events,
            COUNT(DISTINCT f.user_id) AS active_researchers,
            COUNT(DISTINCT f.paper_id) AS distinct_papers
        FROM fact_research_activity f
        JOIN dim_department d ON f.department_id = d.department_id
        GROUP BY d.name
        ORDER BY total_events DESC;
    """).df()
    print(top_dept.to_string(index=False))
    print("\n" + "=" * 60)

if __name__ == "__main__":
    if len(sys.argv) > 1:
        run_query(" ".join(sys.argv[1:]))
    else:
        show_summary()
