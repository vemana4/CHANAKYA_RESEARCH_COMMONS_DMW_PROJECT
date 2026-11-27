from fastapi import APIRouter, Depends, HTTPException, Query, Request, UploadFile, File, Form
from typing import Optional, List, Dict, Any
from pydantic import BaseModel
from datetime import datetime, timezone
import uuid
from app.infrastructure.database.repository import db
from app.infrastructure.storage.r2_storage import r2_storage
from app.core.permissions import get_current_user, CurrentUser
from app.core.security import decode_token

router = APIRouter(prefix="/posts", tags=["Discussions & Community"])

class PostImageMeta(BaseModel):
    id: Optional[str] = None
    url: str
    filename: Optional[str] = None
    caption: Optional[str] = None
    alt_text: Optional[str] = None
    width: Optional[int] = None
    height: Optional[int] = None
    size: Optional[int] = None

class CreatePostRequest(BaseModel):
    title: str
    content: str
    attached_paper_id: Optional[str] = None
    tags: Optional[List[str]] = []
    images: Optional[List[Dict[str, Any]]] = []
    external_link: Optional[str] = None

class CreateCommentRequest(BaseModel):
    content: str
    parent_comment_id: Optional[str] = None

class ReportPostRequest(BaseModel):
    reason: str

def format_post_comments(post_id: str, prefiltered_comms: Optional[List[Dict[str, Any]]] = None) -> List[Dict[str, Any]]:
    """Format and nest comments and replies for a given post."""
    post_comms = (
        prefiltered_comms
        if prefiltered_comms is not None
        else [c for c in db.comments.values() if c.get("post_id") == post_id]
    )
    
    root_comments = []
    replies_by_parent = {}
    
    for c in post_comms:
        author = c.get("author") or {}
        author_id = author.get("id") or c.get("author_id", "usr-student-001")
        prof = db.profiles.get(author_id, {})
        
        formatted = {
            "id": c["id"],
            "postId": post_id,
            "content": c.get("content", ""),
            "authorId": author_id,
            "authorName": author.get("name") or prof.get("name", "Chanakya Scholar"),
            "authorRole": author.get("role") or prof.get("role", "researcher"),
            "authorAvatar": author.get("avatar") or prof.get("avatar_url", ""),
            "authorDept": author.get("department") or prof.get("department", "Computer Science & Engineering"),
            "timestamp": c.get("created_at", "Recently"),
            "upvotes": int(c.get("upvotes", 0) or 0),
            "parentCommentId": c.get("parent_comment_id"),
            "replies": []
        }
        
        parent_id = c.get("parent_comment_id")
        if parent_id:
            replies_by_parent.setdefault(parent_id, []).append(formatted)
        else:
            root_comments.append(formatted)
            
    for rc in root_comments:
        rc["replies"] = replies_by_parent.get(rc["id"], [])
        
    return root_comments

@router.post("/upload-image")
async def upload_post_image(
    file: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    user: CurrentUser = Depends(get_current_user)
):
    """Upload post photo to Cloudflare R2 / S3 storage with local fallback."""
    allowed_types = ["image/jpeg", "image/png", "image/webp", "image/gif"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported image type: {file.content_type}. Allowed: JPG, PNG, WebP, GIF."
        )

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image file exceeds maximum 10MB limit.")

    try:
        meta = r2_storage.upload_image(content, file.filename or "photo.jpg", content_type=file.content_type)
        if caption:
            meta["caption"] = caption
        return meta
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("")
def list_posts(
    request: Request,
    tag: Optional[str] = Query(None),
    feed: Optional[str] = Query("latest"),
    limit: int = 40,
):
    """List community discussions with support for personalized For-You / Following ranking."""
    posts = list(db.posts.values())
    if tag:
        posts = [p for p in posts if tag in p.get("tags", [])]

    # Identify caller optionally for personalized feed ranking
    viewer_id: Optional[str] = None
    auth_hdr = request.headers.get("authorization", "")
    if auth_hdr.startswith("Bearer "):
        try:
            viewer_id = decode_token(auth_hdr.split(" ", 1)[1]).get("sub")
        except Exception:
            viewer_id = None

    if feed == "popular":
        posts.sort(key=lambda x: int(x.get("upvotes", 0) or 0), reverse=True)
    elif feed in ("personalized", "following") and viewer_id:
        followed_users = {
            target_uid
            for target_uid, followers in db.follows.items()
            if viewer_id in followers
        }
        prof = db.profiles.get(viewer_id, {})
        viewer_topics = {
            t.lower()
            for t in (list(prof.get("research_interests") or []) + list(prof.get("followed_topics") or []))
        }
        if feed == "following":
            posts = [
                p
                for p in posts
                if ((p.get("author") or {}).get("id") in followed_users or p.get("author_id") in followed_users)
            ]

        def _personal_score(post: Dict[str, Any]) -> tuple:
            author_id = (post.get("author") or {}).get("id") or post.get("author_id")
            from_followed = 3.0 if author_id in followed_users else 0.0
            tags_lower = " ".join(post.get("tags") or []).lower() + " " + (post.get("title") or "").lower()
            topic_hits = sum(1.5 for t in viewer_topics if t in tags_lower)
            votes = min(5.0, int(post.get("upvotes", 0) or 0) * 0.1)
            return (from_followed + topic_hits + votes, post.get("created_at", ""))

        posts.sort(key=_personal_score, reverse=True)
    else:
        posts.sort(key=lambda x: x.get("created_at", ""), reverse=True)

    # Group comments once in O(C) so listing posts remains sub-millisecond with 2,000+ comments
    comments_by_post: Dict[str, List[Dict[str, Any]]] = {}
    for c in db.comments.values():
        comments_by_post.setdefault(c.get("post_id", ""), []).append(c)

    results = []
    for p in posts[:limit]:
        p_copy = dict(p)
        comms = format_post_comments(p["id"], comments_by_post.get(p["id"], []))
        p_copy["comments"] = comms
        p_copy["comments_count"] = len(comms)
        p_copy["upvotes"] = int(p_copy.get("upvotes", 0) or 0)
        p_copy["shares"] = int(p_copy.get("shares", 0) or 0)
        p_copy["hasUpvoted"] = bool(viewer_id and viewer_id in p_copy.get("upvoted_by", []))
        results.append(p_copy)
    return results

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
        "images": req.images or [],
        "external_link": req.external_link,
        "upvotes": 1,
        "upvoted_by": [user.id],
        "shares": 0,
        "comments_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    db.posts[post_id] = new_post
    db.save()

    # Sync live to Supabase
    db.mutate_supabase("posts", {
        "id": post_id,
        "title": req.title,
        "content": req.content,
        "author_id": user.id,
        "attached_paper_id": req.attached_paper_id,
        "tags": req.tags or ["General"],
        "upvotes": 1
    })

    db.publish_outbox("post.created", user.id, {"post_id": post_id, "title": req.title})
    return new_post

@router.get("/{post_id}")
def get_post(post_id: str, request: Request):
    p = db.posts.get(post_id)
    if not p:
        raise HTTPException(status_code=404, detail="Post not found")
    
    viewer_id = None
    auth_hdr = request.headers.get("authorization", "")
    if auth_hdr.startswith("Bearer "):
        try:
            viewer_id = decode_token(auth_hdr.split(" ", 1)[1]).get("sub")
        except Exception:
            viewer_id = None

    p_copy = dict(p)
    comms = format_post_comments(post_id)
    p_copy["comments"] = comms
    p_copy["comments_count"] = len(comms)
    p_copy["upvotes"] = int(p_copy.get("upvotes", 0) or 0)
    p_copy["shares"] = int(p_copy.get("shares", 0) or 0)
    p_copy["hasUpvoted"] = bool(viewer_id and viewer_id in p_copy.get("upvoted_by", []))
    return p_copy

@router.delete("/{post_id}")
def delete_post(post_id: str, user: CurrentUser = Depends(get_current_user)):
    """Delete a research post and permanently remove associated photos from R2/storage."""
    post = db.posts.get(post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Verify permission: only author or administrator
    author_id = post.get("author", {}).get("id") or post.get("author_id")
    if user.role != "admin" and author_id != user.id:
        raise HTTPException(status_code=403, detail="Unauthorized: Only author or admin can delete this post.")
    
    # Clean up associated photos from storage
    cleaned_images = 0
    images = post.get("images", [])
    for img in images:
        img_url = img.get("url") if isinstance(img, dict) else str(img)
        thumb_url = img.get("thumbnail_url") if isinstance(img, dict) else None
        if img_url:
            r2_storage.delete_file(img_url)
            cleaned_images += 1
        if thumb_url and thumb_url != img_url:
            r2_storage.delete_file(thumb_url)
            cleaned_images += 1

    del db.posts[post_id]
    db.save()

    # Outbox & Supabase event
    db.publish_outbox("post.deleted", user.id, {"post_id": post_id, "cleaned_images": cleaned_images})
    return {"status": "success", "deleted_post_id": post_id, "cleaned_images": cleaned_images}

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
            "department": author_prof.get("department", "Computer Science & Engineering"),
            "avatar": author_prof.get("avatar_url", "")
        },
        "created_at": datetime.now(timezone.utc).isoformat(),
        "upvotes": 0
    }

    db.comments[comm_id] = new_comment
    db.posts[post_id]["comments_count"] = db.posts[post_id].get("comments_count", 0) + 1
    db.save()

    # Outbox event
    db.publish_outbox("comment.created", user.id, {"post_id": post_id, "comment_id": comm_id})

    formatted_comms = format_post_comments(post_id)
    return {
        "id": comm_id,
        "postId": post_id,
        "content": req.content,
        "authorId": user.id,
        "authorName": author_prof.get("name", user.name),
        "authorRole": user.role,
        "authorAvatar": author_prof.get("avatar_url", ""),
        "authorDept": author_prof.get("department", "Computer Science & Engineering"),
        "timestamp": "Just now",
        "upvotes": 0,
        "parentCommentId": req.parent_comment_id,
        "replies": [],
        "comments": formatted_comms,
        "comments_count": len(formatted_comms)
    }

@router.delete("/{post_id}/comments/{comment_id}")
def delete_comment(post_id: str, comment_id: str, user: CurrentUser = Depends(get_current_user)):
    """Delete a comment or nested reply (author, post author, or admin)."""
    post = db.posts.get(post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    comment = db.comments.get(comment_id)
    if not comment or comment.get("post_id") != post_id:
        raise HTTPException(status_code=404, detail="Comment not found")

    comment_author_id = (comment.get("author") or {}).get("id") or comment.get("author_id")
    post_author_id = (post.get("author") or {}).get("id") or post.get("author_id")

    if user.role != "admin" and comment_author_id != user.id and post_author_id != user.id:
        raise HTTPException(status_code=403, detail="Unauthorized: Only the comment author, post author, or admin can delete this comment.")

    # Delete target comment and any child replies
    child_ids = [
        cid for cid, c in db.comments.items()
        if c.get("post_id") == post_id and c.get("parent_comment_id") == comment_id
    ]
    for cid in child_ids:
        del db.comments[cid]
    del db.comments[comment_id]

    formatted_comms = format_post_comments(post_id)
    post["comments_count"] = len(formatted_comms)
    db.save()

    db.publish_outbox("comment.deleted", user.id, {"post_id": post_id, "comment_id": comment_id})
    return {
        "status": "success",
        "deleted_comment_id": comment_id,
        "comments": formatted_comms,
        "comments_count": len(formatted_comms),
    }

@router.post("/{post_id}/share")
def share_post(post_id: str, request: Request):
    """Increment post share counter when shared or link-copied."""
    post = db.posts.get(post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    actor_id = "guest"
    auth_hdr = request.headers.get("authorization", "")
    if auth_hdr.startswith("Bearer "):
        try:
            actor_id = decode_token(auth_hdr.split(" ", 1)[1]).get("sub") or "guest"
        except Exception:
            actor_id = "guest"

    post["shares"] = int(post.get("shares", 0) or 0) + 1
    db.save()
    db.publish_outbox("post.shared", actor_id, {"post_id": post_id, "shares": post["shares"]})
    return {
        "post_id": post_id,
        "shares": post["shares"],
    }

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
    return {
        "post_id": post_id,
        "upvotes": post["upvotes"],
        "user_upvoted": upvoted,
        "hasUpvoted": upvoted
    }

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
