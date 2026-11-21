from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime, timezone
import uuid
from app.infrastructure.database.repository import db
from app.core.permissions import get_current_user, CurrentUser

router = APIRouter(prefix="/posts", tags=["Discussions & Community"])

class CreatePostRequest(BaseModel):
    title: str
    content: str
    attached_paper_id: Optional[str] = None
    tags: Optional[List[str]] = []

class CreateCommentRequest(BaseModel):
    content: str
    parent_comment_id: Optional[str] = None

class ReportPostRequest(BaseModel):
    reason: str

@router.get("")
def list_posts(tag: Optional[str] = Query(None), limit: int = 40):
    posts = list(db.posts.values())
    if tag:
        posts = [p for p in posts if tag in p.get("tags", [])]
    posts.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return posts[:limit]

@router.post("")
def create_post(req: CreatePostRequest, user: CurrentUser = Depends(get_current_user)):
    post_id = f"post-{uuid.uuid4().hex[:8]}"
    author_prof = db.profiles.get(user.id, {})
    
    new_post = {
        "id": post_id,
        "title": req.title,
        "content": req.content,
        "author": {
            "id": user.id,
            "name": author_prof.get("name", user.name),
            "role": user.role,
            "department": author_prof.get("department", "CSE")
        },
        "attached_paper_id": req.attached_paper_id,
        "tags": req.tags or ["General"],
        "upvotes": 1,
        "upvoted_by": [user.id],
        "comments_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    db.posts[post_id] = new_post
    db.save()

    db.publish_outbox("post.created", user.id, {"post_id": post_id, "title": req.title})
    return new_post

@router.get("/{post_id}")
def get_post(post_id: str):
    p = db.posts.get(post_id)
    if not p:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Retrieve comments for this post
    post_comments = [c for c in db.comments.values() if c.get("post_id") == post_id]
    return {
        **p,
        "comments": post_comments
    }

@router.post("/{post_id}/comments")
def add_comment(post_id: str, req: CreateCommentRequest, user: CurrentUser = Depends(get_current_user)):
    if post_id not in db.posts:
        raise HTTPException(status_code=404, detail="Post not found")

    comm_id = f"comm-{uuid.uuid4().hex[:8]}"
    author_prof = db.profiles.get(user.id, {})
    
    new_comment = {
        "id": comm_id,
        "post_id": post_id,
        "content": req.content,
        "parent_comment_id": req.parent_comment_id,
        "author": {
            "id": user.id,
            "name": author_prof.get("name", user.name),
            "role": user.role,
            "department": author_prof.get("department", "CSE")
        },
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    db.comments[comm_id] = new_comment
    db.posts[post_id]["comments_count"] = db.posts[post_id].get("comments_count", 0) + 1
    db.save()

    return new_comment

@router.post("/{post_id}/upvote")
def toggle_upvote(post_id: str, user: CurrentUser = Depends(get_current_user)):
    if post_id not in db.posts:
        raise HTTPException(status_code=404, detail="Post not found")

    post = db.posts[post_id]
    upvoted_by = post.setdefault("upvoted_by", [])

    if user.id in upvoted_by:
        upvoted_by.remove(user.id)
        post["upvotes"] = max(0, post.get("upvotes", 1) - 1)
        upvoted = False
    else:
        upvoted_by.append(user.id)
        post["upvotes"] = post.get("upvotes", 0) + 1
        upvoted = True

    db.save()
    return {"post_id": post_id, "upvotes": post["upvotes"], "user_upvoted": upvoted}

@router.post("/{post_id}/report")
def report_post(post_id: str, req: ReportPostRequest, user: CurrentUser = Depends(get_current_user)):
    flag_id = f"flag-{uuid.uuid4().hex[:8]}"
    flag = {
        "id": flag_id,
        "type": "USER_REPORT",
        "actor_id": user.id,
        "actor_name": user.name,
        "target_id": post_id,
        "reason": req.reason,
        "severity": "MEDIUM",
        "status": "PENDING_REVIEW",
        "detected_at": datetime.now(timezone.utc).isoformat()
    }
    db.moderation_flags.append(flag)
    db.save()
    return {"message": "Report submitted for administrator moderation review", "flag_id": flag_id}
