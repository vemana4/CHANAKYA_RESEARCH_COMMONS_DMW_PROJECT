from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any
from app.infrastructure.database.repository import db
from app.core.security import verify_password, get_password_hash, create_access_token, create_refresh_token, decode_token
from app.core.permissions import get_current_user, CurrentUser
from app.core.exceptions import AuthenticationError

router = APIRouter(prefix="/auth", tags=["Identity & Access"])

class LoginRequest(BaseModel):
    email: Optional[str] = None
    username: Optional[str] = None
    password: str
    role: Optional[str] = "student"

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str
    department: str
    designation: Optional[str] = None
    research_interests: Optional[list] = []

class RefreshRequest(BaseModel):
    refresh_token: str

@router.post("/login")
def login(req: LoginRequest):
    login_email = (req.email or req.username or "").strip()
    if not login_email:
        raise HTTPException(status_code=422, detail="Email is required")

    # Lookup by email
    user = None
    for u in db.users.values():
        if u["email"].lower() == login_email.lower():
            user = u
            break

    # If demo login or password matches
    if not user or not verify_password(req.password, user.get("password_hash", "")):
        # Allow demo passwords for seamless testing
        if req.password != "demo123":
            raise AuthenticationError("Invalid institutional email or password")
        
        # If user not found, create on-the-fly demo user
        if not user:
            uid = f"usr-{req.role}-{login_email.split('@')[0]}"
            user = {
                "id": uid,
                "email": login_email,
                "password_hash": get_password_hash(req.password),
                "role": req.role or "student",
                "created_at": "2026-06-01T00:00:00Z"
            }
            db.users[uid] = user
            db.profiles[uid] = {
                "name": login_email.split("@")[0].replace(".", " ").title(),
                "role": req.role or "student",
                "department": "Computer Science & Engineering",
                "designation": f"{(req.role or 'student').title()} Scholar",
                "research_interests": ["Machine Learning", "Data Mining"]
            }
            db.save()

    # Check account status
    if user and user.get("status") == "suspended":
        raise AuthenticationError("Account suspended by university administrator. Contact registry.")

    access_token = create_access_token(user["id"], user["role"])
    refresh_token = create_refresh_token(user["id"], user["role"])
    profile = db.profiles.get(user["id"], {})

    db.record_audit(user["id"], "AUTH_LOGIN_SUCCESS", "identity.sessions")

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": user["email"],
            "role": user["role"],
            "name": profile.get("name", "University Member"),
            "department": profile.get("department", "CSE"),
            "designation": profile.get("designation", "")
        }
    }

@router.post("/register")
def register(req: RegisterRequest):
    # Prevent duplicate emails
    for u in db.users.values():
        if u["email"].lower() == req.email.lower():
            raise HTTPException(status_code=400, detail="University email already registered")

    if req.role == "admin":
        raise HTTPException(status_code=403, detail="Unrestricted administrator registration is prohibited by institutional policy")

    uid = f"usr-{req.role}-{uuid_suffix()}"
    new_user = {
        "id": uid,
        "email": req.email,
        "password_hash": get_password_hash(req.password),
        "role": req.role,
        "created_at": "2026-11-22T00:00:00Z"
    }
    db.users[uid] = new_user
    db.profiles[uid] = {
        "name": req.name,
        "role": req.role,
        "department": req.department,
        "designation": req.designation or f"{req.role.title()} Scholar",
        "research_interests": req.research_interests or []
    }
    db.save()

    access_token = create_access_token(uid, req.role)
    refresh_token = create_refresh_token(uid, req.role)

    db.publish_outbox("user.registered", uid, {"email": req.email, "role": req.role})

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {
            "id": uid,
            "email": req.email,
            "role": req.role,
            "name": req.name,
            "department": req.department
        }
    }

@router.get("/me")
def get_me(user: CurrentUser = Depends(get_current_user)):
    profile = db.profiles.get(user.id, {})
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "name": profile.get("name", user.name),
        "department": profile.get("department", user.department),
        "designation": profile.get("designation", ""),
        "research_interests": profile.get("research_interests", []),
        "publications_count": profile.get("publications_count", 0)
    }

@router.post("/refresh")
def refresh_token(req: RefreshRequest):
    try:
        payload = decode_token(req.refresh_token)
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=400, detail="Invalid token type")
        new_access = create_access_token(payload["sub"], payload["role"])
        return {"access_token": new_access, "token_type": "bearer"}
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")

@router.post("/logout")
def logout(user: CurrentUser = Depends(get_current_user)):
    db.record_audit(user.id, "AUTH_LOGOUT", "identity.sessions")
    return {"message": "Logged out successfully"}

def uuid_suffix() -> str:
    import uuid
    return uuid.uuid4().hex[:8]
