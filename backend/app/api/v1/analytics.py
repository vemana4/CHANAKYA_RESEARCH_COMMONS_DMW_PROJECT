from fastapi import APIRouter, Depends, Response
from app.config import settings
from app.infrastructure.cache.upstash_cache import cache
from app.infrastructure.database.repository import db
from app.infrastructure.storage.r2_storage import r2_storage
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

@router.get("/audit-logs")
def get_audit_logs(
    limit: int = 100,
    action: str = "all",
    user: CurrentUser = Depends(require_role(["admin"])),
):
    """Return chronological governance & security audit trail for admin console."""
    logs = list(reversed(db.audit_log or []))
    if action and action != "all":
        logs = [e for e in logs if action.lower() in str(e.get("action", "")).lower()]
    safe_limit = max(1, min(int(limit), 300))
    enriched = []
    for entry in logs[:safe_limit]:
        actor_id = entry.get("actor_id", "system")
        actor_prof = db.profiles.get(actor_id, {})
        actor_user = db.users.get(actor_id, {})
        enriched.append({
            **entry,
            "actor_name": actor_prof.get("name") or actor_user.get("name") or actor_id,
            "actor_role": actor_user.get("role", "system"),
        })
    return enriched

@router.get("/system-health")
def get_system_health(user: CurrentUser = Depends(require_role(["admin"]))):
    """Live infrastructure telemetry across DuckDB, Operational Store, Supabase, R2, and Redis."""
    warehouse.ensure_populated(db)
    fact_count = int(warehouse.conn.execute("SELECT COUNT(*) FROM fact_research_activity").fetchone()[0])
    dim_paper_count = int(warehouse.conn.execute("SELECT COUNT(*) FROM dim_paper").fetchone()[0])
    pending_flags = len([f for f in db.moderation_flags if "pending" in str(f.get("status", "")).lower()])
    suspended_users = len([u for u in db.users.values() if u.get("status") == "suspended"])
    return {
        "operational_store": {
            "users": len(db.users),
            "faculty_profiles": len(db.faculty_profiles),
            "papers": len(db.papers),
            "posts": len(db.posts),
            "comments": len(db.comments),
            "saves": len(db.saves),
            "announcements": len(db.announcements),
            "audit_events": len(db.audit_log),
            "suspended_users": suspended_users,
            "pending_flags": pending_flags,
        },
        "warehouse": {
            "status": "ONLINE",
            "fact_research_activity": fact_count,
            "dim_paper": dim_paper_count,
        },
        "integrations": {
            "cloudflare_r2": bool(r2_storage.is_configured),
            "supabase": bool(settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY),
            "redis_cache": bool(getattr(cache, "is_connected", False)),
        },
    }

@router.post("/refresh-warehouse")
def refresh_warehouse_marts(admin: CurrentUser = Depends(require_role(["admin"]))):
    """Rebuild DuckDB Star Schema marts and Gold Apache Parquet exports on demand."""
    warehouse.refresh_mart(db)
    warehouse.export_lakehouse_parquet()
    fact_count = int(warehouse.conn.execute("SELECT COUNT(*) FROM fact_research_activity").fetchone()[0])
    db.record_audit(admin.id, "ADMIN_REFRESH_WAREHOUSE", "warehouse.duckdb", {"fact_events": fact_count})
    return {
        "status": "SUCCESS",
        "fact_research_activity": fact_count,
        "papers": len(db.papers),
        "users": len(db.users),
    }
