from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from typing import Optional, List
from app.infrastructure.database.repository import db
from app.infrastructure.cache.upstash_cache import cache
from app.core.permissions import get_current_user, CurrentUser
from ml.recommendations.recommender import RecommenderEngine

router = APIRouter(prefix="/recommendations", tags=["F6 Recommendation Engine"])

recommender = RecommenderEngine(db)

class FeedbackRequest(BaseModel):
    item_id: str
    action: str # "click", "save", "dismiss"

@router.get("/papers")
def get_paper_recommendations(limit: int = 10, user: CurrentUser = Depends(get_current_user)):
    cache_key = f"crc:recs:papers:{user.id}:{limit}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    recs = recommender.recommend_papers(user.id, limit=limit)
    cache.set(cache_key, recs, ttl_seconds=300)
    return recs

@router.get("/members")
def get_collaborator_recommendations(limit: int = 5, user: CurrentUser = Depends(get_current_user)):
    cache_key = f"crc:recs:collab:{user.id}:{limit}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    collabs = recommender.recommend_collaborators(user.id, limit=limit)
    cache.set(cache_key, collabs, ttl_seconds=300)
    return collabs

@router.get("/papers/{paper_id}/also-saved")
def get_also_saved_papers(paper_id: str, limit: int = 5):
    cache_key = f"crc:recs:also_saved:{paper_id}:{limit}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    also_saved = recommender.get_also_saved(paper_id, limit=limit)
    cache.set(cache_key, also_saved, ttl_seconds=600)
    return also_saved

@router.post("/feedback")
def submit_recommendation_feedback(req: FeedbackRequest, user: CurrentUser = Depends(get_current_user)):
    db.publish_outbox("recommendation.feedback", user.id, {"item_id": req.item_id, "action": req.action})
    return {"message": "Feedback recorded", "status": "ok"}
