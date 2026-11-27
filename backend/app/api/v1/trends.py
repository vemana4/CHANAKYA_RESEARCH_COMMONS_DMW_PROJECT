from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
from app.infrastructure.database.repository import db
from app.infrastructure.cache.upstash_cache import cache
from app.core.permissions import require_role, CurrentUser
from ml.anomaly_detection.trend_detector import TrendAndSpamDetector
from warehouse.duckdb.warehouse_engine import warehouse

router = APIRouter(prefix="/trends", tags=["F7 Trends & Monitoring"])

detector = TrendAndSpamDetector(db)

class FlagReviewRequest(BaseModel):
    decision: str # "APPROVE", "DISMISS", "BAN_USER"
    notes: Optional[str] = ""

@router.get("")
def get_trending_topics(limit: int = 10, window_days: int = 30):
    cache_key = f"crc:trends:topics:{limit}:{window_days}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    trends = detector.get_trending_topics(limit=limit, window_days=window_days)
    cache.set(cache_key, trends, ttl_seconds=120)
    return trends

@router.get("/analytics")
def get_trends_analytics(window_days: int = 30, school: str = "All"):
    cache_key = f"crc:trends:analytics:{window_days}:{school}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    analytics = warehouse.get_trends_analytics(db, window_days=window_days, school=school)
    cache.set(cache_key, analytics, ttl_seconds=120)
    return analytics

@router.get("/admin/flags")
def get_moderation_flags(user: CurrentUser = Depends(require_role(["admin"]))):
    return detector.get_moderation_flags()

@router.post("/admin/flags/{flag_id}/review")
def review_moderation_flag(flag_id: str, req: FlagReviewRequest, user: CurrentUser = Depends(require_role(["admin"]))):
    target_flag = next((f for f in db.moderation_flags if f.get("id") == flag_id), None)
    if target_flag is None:
        # Check live auto-detected flags and promote to persistent moderation_flags
        auto_match = next((f for f in detector.get_moderation_flags() if f.get("id") == flag_id), None)
        if auto_match is not None:
            target_flag = dict(auto_match)
            db.moderation_flags.append(target_flag)

    if target_flag is None:
        raise HTTPException(status_code=404, detail="Moderation flag not found")

    target_flag["status"] = req.decision
    target_flag["reviewed_by"] = user.id
    target_flag["notes"] = req.notes
    target_flag["reviewed_at"] = datetime.now(timezone.utc).isoformat()

    suspended_actor = None
    if req.decision == "BAN_USER":
        actor_id = target_flag.get("actor_id")
        if actor_id and actor_id in db.users and actor_id != user.id:
            db.users[actor_id]["status"] = "suspended"
            suspended_actor = actor_id

    db.save()
    db.record_audit(
        user.id,
        "MODERATION_FLAG_REVIEWED",
        f"flag:{flag_id}",
        {"decision": req.decision, "notes": req.notes, "suspended_actor": suspended_actor},
    )
    return {"message": "Flag reviewed successfully", "flag": target_flag, "suspended_actor": suspended_actor}
