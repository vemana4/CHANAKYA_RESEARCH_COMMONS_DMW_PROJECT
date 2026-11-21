from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional, List
from pydantic import BaseModel
from app.infrastructure.database.repository import db
from app.core.permissions import get_current_user, CurrentUser

router = APIRouter(prefix="/users", tags=["Members & Profiles"])

class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    designation: Optional[str] = None
    department: Optional[str] = None
    research_interests: Optional[List[str]] = None
    bio: Optional[str] = None

@router.get("")
def list_members(
    role: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    limit: int = 50
):
    results = []
    for u_id, prof in db.profiles.items():
        if role and prof.get("role") != role:
            continue
        if department and prof.get("department") != department:
            continue
        
        followers = len(db.follows.get(u_id, set()))
        results.append({
            "id": u_id,
            "name": prof.get("name"),
            "role": prof.get("role", "researcher"),
            "department": prof.get("department"),
            "designation": prof.get("designation"),
            "research_interests": prof.get("research_interests", []),
            "followers_count": followers,
            "publications_count": prof.get("publications_count", 0)
        })
    return results[:limit]

@router.get("/{user_id}")
def get_user_profile(user_id: str):
    prof = db.profiles.get(user_id)
    if not prof:
        raise HTTPException(status_code=404, detail="Member profile not found")
    
    followers = len(db.follows.get(user_id, set()))
    return {
        "id": user_id,
        "name": prof.get("name"),
        "role": prof.get("role"),
        "department": prof.get("department"),
        "designation": prof.get("designation"),
        "research_interests": prof.get("research_interests", []),
        "bio": prof.get("bio", ""),
        "followers_count": followers,
        "publications_count": prof.get("publications_count", 0)
    }

@router.patch("/me")
def update_profile(req: ProfileUpdateRequest, user: CurrentUser = Depends(get_current_user)):
    prof = db.profiles.get(user.id, {})
    if req.name is not None: prof["name"] = req.name
    if req.designation is not None: prof["designation"] = req.designation
    if req.department is not None: prof["department"] = req.department
    if req.research_interests is not None: prof["research_interests"] = req.research_interests
    if req.bio is not None: prof["bio"] = req.bio

    db.profiles[user.id] = prof
    db.save()
    return {"message": "Profile updated successfully", "profile": prof}

@router.post("/{user_id}/follow")
def follow_member(user_id: str, current_user: CurrentUser = Depends(get_current_user)):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot follow yourself")
    
    if user_id not in db.follows:
        db.follows[user_id] = set()
    db.follows[user_id].add(current_user.id)
    db.save()

    db.publish_outbox("member.followed", current_user.id, {"followed_id": user_id})
    return {"message": "Followed successfully", "followers_count": len(db.follows[user_id])}

@router.delete("/{user_id}/follow")
def unfollow_member(user_id: str, current_user: CurrentUser = Depends(get_current_user)):
    if user_id in db.follows and current_user.id in db.follows[user_id]:
        db.follows[user_id].remove(current_user.id)
        db.save()
    return {"message": "Unfollowed successfully"}
