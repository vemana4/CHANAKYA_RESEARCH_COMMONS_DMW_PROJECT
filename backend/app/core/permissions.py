from typing import Callable, List, Optional
from fastapi import Depends, Header
from app.core.security import decode_token
from app.core.exceptions import AuthenticationError, PermissionDeniedError

ROLE_CAPABILITIES = {
    "student": {
        "read_public_research", "edit_own_profile", "create_posts",
        "save_papers", "create_collections", "follow_members"
    },
    "faculty": {
        "read_public_research", "edit_own_profile", "create_posts",
        "save_papers", "create_collections", "follow_members",
        "post_grant_calls", "mentor_students"
    },
    "researcher": {
        "read_public_research", "edit_own_profile", "create_posts",
        "save_papers", "create_collections", "follow_members",
        "publish_preprints", "cross_disciplinary_collab"
    },
    "admin": {
        "read_public_research", "edit_own_profile", "create_posts",
        "save_papers", "create_collections", "follow_members",
        "view_restricted_analytics", "review_moderation_flags",
        "manage_members", "manage_platform_settings", "export_bi_reports"
    }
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
    """Validate Bearer token or provide mock demo session."""
    if not authorization or not authorization.startswith("Bearer "):
        # For development / swagger testing, default to student demo account if header missing
        return CurrentUser(
            user_id="usr-student-001",
            email="student@chanakyauniversity.edu.in",
            role="student",
            name="Ananya Deshpande",
            department="Computer Science & Engineering"
        )
    
    token = authorization.split("Bearer ", 1)[1].strip()
    try:
        payload = decode_token(token)
        return CurrentUser(
            user_id=payload.get("sub", "usr-anonymous"),
            email=payload.get("email", "user@chanakyauniversity.edu.in"),
            role=payload.get("role", "student"),
            name=payload.get("name", "University Member")
        )
    except Exception:
        raise AuthenticationError("Invalid or expired session token")

def require_role(allowed_roles: List[str]) -> Callable:
    """Dependency factory checking that the current user possesses an allowed role."""
    def role_checker(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if user.role not in allowed_roles:
            raise PermissionDeniedError(
                f"Role '{user.role}' is not authorized to access this resource. Required: {allowed_roles}"
            )
        return user
    return role_checker
