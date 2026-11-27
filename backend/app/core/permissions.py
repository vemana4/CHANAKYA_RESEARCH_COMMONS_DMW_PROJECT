from typing import Callable, List, Optional
from fastapi import Depends, Header
from app.core.exceptions import AuthenticationError, PermissionDeniedError
from app.core.security import decode_token
from app.infrastructure.database.repository import db

ROLE_CAPABILITIES = {
    "student": {
        "read_public_research", "edit_own_profile", "create_posts",
        "save_papers", "create_collections", "follow_members",
    },
    "faculty": {
        "read_public_research", "edit_own_profile", "create_posts",
        "save_papers", "create_collections", "follow_members",
        "post_grant_calls", "mentor_students",
    },
    "researcher": {
        "read_public_research", "edit_own_profile", "create_posts",
        "save_papers", "create_collections", "follow_members",
        "publish_preprints", "cross_disciplinary_collab",
    },
    "admin": {
        "read_public_research", "edit_own_profile", "create_posts",
        "save_papers", "create_collections", "follow_members",
        "view_restricted_analytics", "review_moderation_flags",
        "manage_members", "manage_platform_settings", "export_bi_reports",
    },
}


class CurrentUser:
    def __init__(self, user_id: str, email: str, role: str, name: str = "", department: str = ""):
        self.id = user_id
        self.email = email
        self.role = role
        self.name = name
        self.department = department

    def has_capability(self, capability: str) -> bool:
        capabilities = ROLE_CAPABILITIES.get(self.role, set())
        return capability in capabilities


def get_current_user(authorization: Optional[str] = Header(None)) -> CurrentUser:
    """Strictly validate JWT Bearer token without unauthenticated demo fallback."""
    if not authorization or not authorization.startswith("Bearer "):
        raise AuthenticationError("Authentication required. Please sign in with your institutional credentials or Mail OTP.")

    token = authorization.split("Bearer ", 1)[1].strip()
    try:
        payload = decode_token(token)
        if payload.get("type") != "access":
            raise AuthenticationError("Invalid session token type.")
        user_id = payload.get("sub")
        if not user_id:
            raise AuthenticationError("Invalid token subject.")
    except AuthenticationError:
        raise
    except Exception:
        raise AuthenticationError("Invalid or expired session token.")

    user_rec = db.users.get(user_id)
    if user_rec and user_rec.get("status") == "suspended":
        raise AuthenticationError("Account suspended by university administrator.")

    profile = db.profiles.get(user_id, {})
    return CurrentUser(
        user_id=user_id,
        email=(user_rec.get("email") if user_rec else None) or payload.get("email", ""),
        role=(user_rec.get("role") if user_rec else None) or payload.get("role", "student"),
        name=profile.get("name") or payload.get("name", "University Member"),
        department=profile.get("department", ""),
    )


def require_role(allowed_roles: List[str]) -> Callable:
    """Dependency factory checking that the current user possesses an allowed role."""

    def role_checker(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if user.role not in allowed_roles:
            raise PermissionDeniedError(
                f"Role '{user.role}' is not authorized to access this resource. Required: {allowed_roles}"
            )
        return user

    return role_checker
