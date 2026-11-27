from fastapi import APIRouter, Depends, Response
from app.infrastructure.database.repository import db
from app.core.permissions import require_role, CurrentUser
from warehouse.duckdb.warehouse_engine import warehouse

router = APIRouter(prefix="/admin/analytics", tags=["F9 Institutional Analytics & Warehouse"])

@router.get("/overview")
def get_analytics_overview(user: CurrentUser = Depends(require_role(["admin"]))):
    total_papers = len(db.papers)
    total_users = len(db.users)
    total_saves = len(db.saves)
    total_posts = len(db.posts)
    
    return {
        "total_scholarly_papers": total_papers,
        "active_institutional_members": total_users,
        "library_saves_count": total_saves,
        "discussions_count": total_posts,
        "monitored_topics_count": 12,
        "warehouse_status": "ONLINE (DuckDB Star Schema)",
        "lakehouse_format": "Apache Parquet / Silver & Gold Marts"
    }

@router.get("/departments")
def get_department_rankings(user: CurrentUser = Depends(require_role(["admin"]))):
    return warehouse.get_department_rankings()

@router.get("/topics")
def get_top_topics(user: CurrentUser = Depends(require_role(["admin"]))):
    return warehouse.get_top_topics_mart(limit=10)

@router.get("/collaboration")
def get_collaboration_matrix(user: CurrentUser = Depends(require_role(["admin"]))):
    return warehouse.get_cross_department_collaboration_matrix()

@router.get("/drilldown")
def get_analytics_drilldown(
    department_id: str = "",
    topic_name: str = "",
    user: CurrentUser = Depends(require_role(["admin"])),
):
    return warehouse.get_analytics_drilldown(
        department_id=department_id or None,
        topic_name=topic_name or None,
    )

@router.get("/export")
def export_analytics_csv(user: CurrentUser = Depends(require_role(["admin"]))):
    csv_data = warehouse.export_analytics_csv()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=chanakya_institutional_analytics.csv"}
    )

@router.post("/export-parquet")
def export_lakehouse_parquet_files(user: CurrentUser = Depends(require_role(["admin"]))):
    warehouse.export_lakehouse_parquet()
    return {
        "status": "SUCCESS",
        "format": "Apache Parquet (Snappy compressed)",
        "destination": "backend/data/lakehouse/gold/",
        "tables": ["dim_department", "dim_user", "dim_paper", "fact_research_activity"]
    }
