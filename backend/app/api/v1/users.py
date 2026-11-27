from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from typing import Optional, List
from pydantic import BaseModel
from urllib.parse import quote
import secrets
import uuid
from datetime import datetime, timezone
from app.infrastructure.database.repository import db
from app.core.permissions import get_current_user, require_role, CurrentUser
from app.core.security import get_password_hash
from app.infrastructure.storage.r2_storage import r2_storage

router = APIRouter(prefix="/users", tags=["Members & Profiles"])

class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    designation: Optional[str] = None
    department: Optional[str] = None
    research_interests: Optional[List[str]] = None
    bio: Optional[str] = None
    avatar: Optional[str] = None

class AdminRoleUpdateRequest(BaseModel):
    role: str

class AdminStatusUpdateRequest(BaseModel):
    status: str

class AdminVerifyUpdateRequest(BaseModel):
    is_verified: bool

class AdminCreateUserRequest(BaseModel):
    name: str
    email: str
    role: str = "student"
    school: str = "School of Engineering"
    department: str = "Computer Science & Engineering"
    designation: Optional[str] = None
    research_interests: Optional[List[str]] = None

class AdminBulkActionRequest(BaseModel):
    user_ids: List[str]
    action: str  # verify | unverify | suspend | activate

@router.get("")
def list_members(
    role: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    limit: int = 300
):
    results = []
    for u_id, prof in db.profiles.items():
        user_record = db.users.get(u_id, {})
        u_role = prof.get("role", user_record.get("role", "student"))
        u_status = user_record.get("status", "active")

        if role and role.lower() != "all" and u_role != role.lower():
            continue
        if department and department.lower() != "all" and prof.get("department") != department:
            continue
        if status and status.lower() != "all" and u_status != status.lower():
            continue
        
        followers = len(db.follows.get(u_id, set()))
        name = prof.get("name", "Scholar")
        avatar = prof.get("avatar") or prof.get("avatar_url") or ""
        if not avatar or "unsplash.com" in avatar:
            from urllib.parse import quote
            avatar = f"https://ui-avatars.com/api/?name={quote(name)}&background=002561&color=fff"
        results.append({
            "id": u_id,
            "name": name,
            "email": user_record.get("email", f"{u_id}@chanakyauniversity.edu.in"),
            "role": u_role,
            "school": prof.get("school", "School of Biosciences"),
            "department": prof.get("department", "General Academics"),
            "designation": prof.get("designation", "Scholar"),
            "bio": prof.get("bio", ""),
            "personal_website": prof.get("personal_website", ""),
            "avatar": avatar,
            "research_interests": prof.get("research_interests", []),
            "followers_count": followers,
            "publications_count": prof.get("publications_count", 0),
            "status": u_status,
            "is_verified": prof.get("is_verified", True),
            "joined_date": user_record.get("created_at", "2024-01-01T00:00:00Z")[:10]
        })
    return results[:limit]

@router.get("/{user_id}")
def get_user_profile(user_id: str):
    prof = db.profiles.get(user_id)
    if not prof:
        raise HTTPException(status_code=404, detail="Member profile not found")
    
    followers = len(db.follows.get(user_id, set()))
    user_posts = [
        p for p in db.posts.values()
        if (p.get("author") or {}).get("id") == user_id or p.get("author_id") == user_id
    ]
    user_post_ids = {p.get("id") for p in user_posts}
    likes_received = sum(int(p.get("upvotes", 0) or 0) for p in user_posts)
    shares_received = sum(int(p.get("shares", 0) or 0) for p in user_posts)
    comments_received = sum(
        1 for c in db.comments.values() if c.get("post_id") in user_post_ids
    )
    comments_authored = sum(
        1 for c in db.comments.values()
        if ((c.get("author") or {}).get("id") or c.get("author_id")) == user_id
    )
    estimated_views = sum(
        int(p.get("upvotes", 0) or 0) * 7
        + int(p.get("shares", 0) or 0) * 5
        + 48
        for p in user_posts
    ) + comments_received * 12

    return {
        "id": user_id,
        "name": prof.get("name"),
        "role": prof.get("role"),
        "department": prof.get("department"),
        "designation": prof.get("designation"),
        "avatar": prof.get("avatar"),
        "research_interests": prof.get("research_interests", []),
        "bio": prof.get("bio", ""),
        "followers_count": followers,
        "publications_count": prof.get("publications_count", 0),
        "performance": {
            "posts_count": len(user_posts),
            "likes_received": likes_received,
            "comments_received": comments_received,
            "shares_received": shares_received,
            "comments_authored": comments_authored,
            "estimated_views": estimated_views,
        },
    }

@router.patch("/me")
def update_profile(req: ProfileUpdateRequest, user: CurrentUser = Depends(get_current_user)):
    prof = db.profiles.get(user.id, {})
    if req.name is not None: prof["name"] = req.name
    if req.designation is not None: prof["designation"] = req.designation
    if req.department is not None: prof["department"] = req.department
    if req.research_interests is not None: prof["research_interests"] = req.research_interests
    if req.bio is not None: prof["bio"] = req.bio
    if req.avatar is not None: prof["avatar"] = req.avatar

    db.profiles[user.id] = prof
    db.save()

    # Sync to Supabase
    db.mutate_supabase("profiles", {
        "user_id": user.id,
        "name": prof.get("name"),
        "department": prof.get("department"),
        "designation": prof.get("designation"),
        "research_interests": prof.get("research_interests", []),
        "bio": prof.get("bio")
    })

    return {"message": "Profile updated successfully", "profile": prof}

@router.post("/me/avatar")
async def upload_user_avatar(
    file: UploadFile = File(...),
    user: CurrentUser = Depends(get_current_user)
):
    """Upload new profile photo to Cloudflare R2 / S3 storage with local fallback."""
    allowed_types = ["image/jpeg", "image/png", "image/webp", "image/jpg"]
    if file.content_type and file.content_type.lower() not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported format '{file.content_type}'. Please upload JPG, PNG, or WebP images."
        )

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Avatar image exceeds maximum 10MB limit.")

    try:
        meta = r2_storage.upload_image(
            content,
            f"avatar_{user.id}_{file.filename or 'photo.jpg'}",
            content_type=file.content_type
        )
        avatar_url = meta.get("url")

        prof = db.profiles.get(user.id, {})
        prof["avatar"] = avatar_url
        db.profiles[user.id] = prof
        db.save()

        # Sync to Supabase
        db.mutate_supabase("profiles", {
            "user_id": user.id,
            "avatar": avatar_url
        })

        db.publish_outbox("profile.avatar_updated", user.id, {"avatar_url": avatar_url})
        return {
            "status": "success",
            "avatar_url": avatar_url,
            "thumbnail_url": meta.get("thumbnail_url", avatar_url),
            "width": meta.get("width"),
            "height": meta.get("height")
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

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


class TopicFollowRequest(BaseModel):
    topic: str


@router.post("/me/topics")
def follow_topic(req: TopicFollowRequest, user: CurrentUser = Depends(get_current_user)):
    topic = req.topic.strip()
    if not topic:
        raise HTTPException(status_code=400, detail="Topic name is required")
    prof = db.profiles.setdefault(user.id, {"user_id": user.id, "role": user.role})
    followed = prof.setdefault("followed_topics", [])
    if topic not in followed:
        followed.append(topic)
    interests = prof.setdefault("research_interests", [])
    if topic not in interests:
        interests.append(topic)
    db.save()
    return {"followed_topics": followed, "research_interests": interests}


@router.delete("/me/topics/{topic}")
def unfollow_topic(topic: str, user: CurrentUser = Depends(get_current_user)):
    prof = db.profiles.get(user.id, {})
    followed = prof.get("followed_topics", [])
    if topic in followed:
        followed.remove(topic)
        db.save()
    return {"followed_topics": followed}

# ==============================================================================
# ADMINISTRATOR USER CONTROL & DELETION ENDPOINTS
# ==============================================================================

@router.delete("/{user_id}")
def delete_user(user_id: str, admin: CurrentUser = Depends(require_role(["admin"]))):
    """Admin-only permanent deletion of user account and all cascaded research entities."""
    if admin.id == user_id:
        raise HTTPException(status_code=400, detail="Administrators cannot delete their own active session account.")
    
    success = db.delete_user(user_id, admin_id=admin.id)
    if not success:
        raise HTTPException(status_code=404, detail="User account not found in university records.")
    
    return {
        "status": "success",
        "message": f"User '{user_id}' and all associated profile, saves, and discussion records permanently deleted."
    }

@router.patch("/{user_id}/role")
def update_user_role(
    user_id: str,
    req: AdminRoleUpdateRequest,
    admin: CurrentUser = Depends(require_role(["admin"]))
):
    """Admin-only modification of user track / role assignment."""
    valid_roles = ["student", "faculty", "researcher", "admin"]
    if req.role.lower() not in valid_roles:
        raise HTTPException(status_code=400, detail=f"Invalid role '{req.role}'. Must be one of {valid_roles}")
    
    user = db.users.get(user_id)
    prof = db.profiles.get(user_id)
    if not user and not prof:
        raise HTTPException(status_code=404, detail="User not found")
    
    new_role = req.role.lower()
    if user:
        user["role"] = new_role
    if prof:
        prof["role"] = new_role
    
    db.save()
    db.record_audit(
        actor_id=admin.id,
        action="ADMIN_UPDATE_USER_ROLE",
        resource=user_id,
        details={"new_role": new_role}
    )
    db.mutate_supabase("users", {"id": user_id, "role": new_role})
    db.mutate_supabase("profiles", {"user_id": user_id, "role": new_role})

    return {
        "status": "success",
        "message": f"Role for user '{user_id}' updated to '{new_role}'.",
        "user_id": user_id,
        "new_role": new_role
    }

@router.patch("/{user_id}/status")
def update_user_status(
    user_id: str,
    req: AdminStatusUpdateRequest,
    admin: CurrentUser = Depends(require_role(["admin"]))
):
    """Admin-only account status control (active, suspended, pending)."""
    valid_statuses = ["active", "suspended", "pending"]
    if req.status.lower() not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status '{req.status}'. Must be one of {valid_statuses}")
    
    if admin.id == user_id and req.status.lower() == "suspended":
        raise HTTPException(status_code=400, detail="Administrators cannot suspend their own active account.")
    
    user = db.users.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    new_status = req.status.lower()
    user["status"] = new_status
    db.save()
    db.record_audit(
        actor_id=admin.id,
        action="ADMIN_UPDATE_USER_STATUS",
        resource=user_id,
        details={"new_status": new_status}
    )

    return {
        "status": "success",
        "message": f"Account status for '{user_id}' set to '{new_status}'.",
        "user_id": user_id,
        "account_status": new_status
    }

@router.patch("/{user_id}/verify")
def update_user_verification(
    user_id: str,
    req: AdminVerifyUpdateRequest,
    admin: CurrentUser = Depends(require_role(["admin"]))
):
    """Admin-only toggle of scholar verification badge."""
    prof = db.profiles.get(user_id)
    if not prof:
        raise HTTPException(status_code=404, detail="User profile not found")
    
    prof["is_verified"] = req.is_verified
    db.save()
    db.record_audit(
        actor_id=admin.id,
        action="ADMIN_UPDATE_VERIFICATION",
        resource=user_id,
        details={"is_verified": req.is_verified}
    )
    return {
        "status": "success",
        "message": f"Verification badge for '{user_id}' set to {req.is_verified}.",
        "is_verified": req.is_verified
    }

@router.post("/{user_id}/reset-password")
def reset_user_password(
    user_id: str,
    admin: CurrentUser = Depends(require_role(["admin"]))
):
    """Admin-only password reset token and temporary password generation."""
    user = db.users.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    temp_pass = f"CU-{secrets.token_hex(4).upper()}#"
    user["password_hash"] = get_password_hash(temp_pass)
    db.save()
    db.record_audit(
        actor_id=admin.id,
        action="ADMIN_RESET_USER_PASSWORD",
        resource=user_id,
        details={"target_email": user.get("email")}
    )
    return {
        "status": "success",
        "message": f"Password reset successfully for '{user_id}'.",
        "temporary_password": temp_pass
    }

@router.post("")
def admin_create_user(
    req: AdminCreateUserRequest,
    admin: CurrentUser = Depends(require_role(["admin"])),
):
    """Admin-only creation/provisioning of a new university scholar account."""
    clean_email = req.email.strip().lower()
    if "@" not in clean_email:
        raise HTTPException(status_code=400, detail="Valid university email is required.")
    if any((u.get("email") or "").lower() == clean_email for u in db.users.values()):
        raise HTTPException(status_code=409, detail=f"Account with email '{clean_email}' already exists.")

    valid_roles = {"student", "faculty", "researcher", "admin"}
    clean_role = req.role.lower().strip()
    if clean_role not in valid_roles:
        raise HTTPException(status_code=400, detail=f"Invalid role '{req.role}'.")

    new_uid = f"usr-{clean_role}-{uuid.uuid4().hex[:6]}"
    temp_pass = f"CU-{secrets.token_hex(4).upper()}#"
    avatar_url = f"https://ui-avatars.com/api/?name={quote(req.name.strip())}&background=002561&color=fff&size=256"
    now_iso = datetime.now(timezone.utc).isoformat()

    user_doc = {
        "id": new_uid,
        "email": clean_email,
        "name": req.name.strip(),
        "role": clean_role,
        "status": "active",
        "password_hash": get_password_hash(temp_pass),
        "created_at": now_iso,
    }
    prof_doc = {
        "user_id": new_uid,
        "name": req.name.strip(),
        "role": clean_role,
        "school": req.school.strip() or "School of Engineering",
        "department": req.department.strip() or "Computer Science & Engineering",
        "designation": req.designation or clean_role.capitalize(),
        "avatar_url": avatar_url,
        "research_interests": req.research_interests or ["Interdisciplinary Research"],
        "bio": f"Provisioned institutional {clean_role} member in {req.department}.",
        "is_verified": True,
        "followers": [],
        "following": [],
    }
    db.users[new_uid] = user_doc
    db.profiles[new_uid] = prof_doc
    db.save()
    db.record_audit(
        actor_id=admin.id,
        action="ADMIN_CREATE_USER",
        resource=new_uid,
        details={"email": clean_email, "role": clean_role, "school": req.school},
    )
    db.mutate_supabase("users", {k: v for k, v in user_doc.items() if k != "password_hash"})
    db.mutate_supabase("profiles", prof_doc)

    return {
        "status": "success",
        "temporary_password": temp_pass,
        "member": {
            "id": new_uid,
            "name": prof_doc["name"],
            "email": clean_email,
            "role": clean_role,
            "school": prof_doc["school"],
            "department": prof_doc["department"],
            "avatar": avatar_url,
            "designation": prof_doc["designation"],
            "research_interests": prof_doc["research_interests"],
            "bio": prof_doc["bio"],
            "is_verified": True,
            "status": "active",
            "followers_count": 0,
            "following_count": 0,
            "publication_count": 0,
        },
    }

@router.post("/bulk-action")
def admin_bulk_user_action(
    req: AdminBulkActionRequest,
    admin: CurrentUser = Depends(require_role(["admin"])),
):
    """Admin-only batch operations on multiple user accounts."""
    action = req.action.lower().strip()
    if action not in {"verify", "unverify", "suspend", "activate"}:
        raise HTTPException(status_code=400, detail=f"Unsupported bulk action '{req.action}'.")

    updated_ids = []
    for uid in req.user_ids:
        if uid == admin.id and action == "suspend":
            continue
        user = db.users.get(uid)
        prof = db.profiles.get(uid)
        if not user and not prof:
            continue
        if action == "verify" and prof:
            prof["is_verified"] = True
        elif action == "unverify" and prof:
            prof["is_verified"] = False
        elif action == "suspend" and user:
            user["status"] = "suspended"
        elif action == "activate" and user:
            user["status"] = "active"
        updated_ids.append(uid)

    db.save()
    db.record_audit(
        actor_id=admin.id,
        action="ADMIN_BULK_USER_ACTION",
        resource=f"users:{len(updated_ids)}",
        details={"action": action, "count": len(updated_ids)},
    )
    return {"status": "success", "action": action, "updated_count": len(updated_ids), "updated_ids": updated_ids}
