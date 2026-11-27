from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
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
    for flag in db.moderation_flags:
        if flag["id"] == flag_id:
            flag["status"] = req.decision
            flag["reviewed_by"] = user.id
            flag["notes"] = req.notes
            db.save()
            db.record_audit(user.id, "MODERATION_FLAG_REVIEWED", f"flag:{flag_id}", {"decision": req.decision})
            return {"message": "Flag reviewed successfully", "flag": flag}
    raise HTTPException(status_code=404, detail="Moderation flag not found")
