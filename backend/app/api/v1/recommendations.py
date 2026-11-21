from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from typing import Optional, List
from app.infrastructure.database.repository import db
from app.core.permissions import get_current_user, CurrentUser
from ml.recommendations.recommender import RecommenderEngine

router = APIRouter(prefix="/recommendations", tags=["F6 Recommendation Engine"])

recommender = RecommenderEngine(db)

class FeedbackRequest(BaseModel):
    item_id: str
    action: str # "click", "save", "dismiss"

@router.get("/papers")
def get_paper_recommendations(limit: int = 10, user: CurrentUser = Depends(get_current_user)):
    return recommender.recommend_papers(user.id, limit=limit)

@router.get("/members")
def get_collaborator_recommendations(limit: int = 5, user: CurrentUser = Depends(get_current_user)):
    return recommender.recommend_collaborators(user.id, limit=limit)

@router.get("/papers/{paper_id}/also-saved")
def get_also_saved_papers(paper_id: str, limit: int = 5):
    return recommender.get_also_saved(paper_id, limit=limit)

@router.post("/feedback")
def submit_recommendation_feedback(req: FeedbackRequest, user: CurrentUser = Depends(get_current_user)):
    db.publish_outbox("recommendation.feedback", user.id, {"item_id": req.item_id, "action": req.action})
    return {"message": "Feedback recorded", "status": "ok"}
