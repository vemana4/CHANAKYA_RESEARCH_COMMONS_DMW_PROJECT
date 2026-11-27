import uuid
from datetime import datetime, timezone
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from app.config import settings
from app.core.exceptions import AuthenticationError
from app.core.permissions import CurrentUser, get_current_user
from app.core.security import (
    create_access_token,
    create_action_token,
    create_refresh_token,
    decode_token,
    get_password_hash,
    verify_action_token,
    verify_password,
)
from app.infrastructure.database.repository import db
from app.services.email_otp_service import email_otp_service

router = APIRouter(prefix="/auth", tags=["Identity & Access"])


class LoginRequest(BaseModel):
    email: Optional[str] = None
    username: Optional[str] = None
    password: str
    role: Optional[str] = None


class OTPRequestPayload(BaseModel):
    email: str
    purpose: Literal["login", "register", "reset_password"] = "login"
    role: Optional[str] = None
    redirect_to: Optional[str] = None


class OTPVerifyPayload(BaseModel):
    email: str
    otp: str
    purpose: Literal["login", "register", "reset_password"] = "login"
    role: Optional[str] = None


class SupabaseExchangePayload(BaseModel):
    access_token: Optional[str] = None
    token_hash: Optional[str] = None
    token_type: Optional[str] = "magiclink"
    purpose: Literal["login", "register", "reset_password"] = "login"
    role: Optional[str] = None


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str
    department: str
    designation: Optional[str] = None
    school: Optional[str] = None
    identifier: Optional[str] = None
    research_interests: Optional[list] = []
    verification_token: str


class RefreshRequest(BaseModel):
    refresh_token: str


class ResetPasswordRequest(BaseModel):
    reset_token: str
    new_password: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


def _issue_session_response(user: dict) -> dict:
    profile = db.profiles.get(user["id"], {})
    email = user["email"]
    role = user["role"]
    name = profile.get("name", "University Member")
    access_token = create_access_token(user["id"], role, email=email, name=name)
    refresh_token = create_refresh_token(user["id"], role)
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": email,
            "role": role,
            "name": name,
            "department": profile.get("department", "CSE"),
            "designation": profile.get("designation", ""),
            "avatar": profile.get("avatar", ""),
            "email_verified": user.get("email_verified", True),
        },
    }


@router.get("/otp/status")
def get_otp_provider_status():
    """Return active Mail OTP delivery backend without exposing credentials."""
    provider = email_otp_service.get_active_provider()
    return {
        "provider": provider,
        "otp_enabled": provider != "unconfigured",
        "supabase_auth": provider == "supabase_auth",
    }


@router.post("/login")
def login(req: LoginRequest):
    login_email = (req.email or req.username or "").strip()
    if not login_email or "@" not in login_email:
        raise HTTPException(status_code=422, detail="A valid email address is required.")

    user = db.find_user_by_email(login_email)
    if not user or not verify_password(req.password, user.get("password_hash", "")):
        raise AuthenticationError("Invalid institutional email or password.")

    if user.get("status") == "suspended":
        raise AuthenticationError("Account suspended by university administrator. Contact registry.")

    if req.role and user.get("role") != req.role:
        raise HTTPException(
            status_code=403,
            detail=f"Account belongs to '{user.get('role')}' role. Please sign in through that portal.",
        )

    db.record_audit(user["id"], "AUTH_LOGIN_SUCCESS", "identity.sessions")
    return _issue_session_response(user)


@router.post("/otp/request")
def request_email_otp(req: OTPRequestPayload, request: Request):
    clean_email = req.email.strip().lower()
    if not clean_email or "@" not in clean_email or "." not in clean_email.split("@")[-1]:
        raise HTTPException(status_code=422, detail="Enter a valid institutional or personal email address.")

    existing = db.find_user_by_email(clean_email)
    if req.purpose == "login":
        if not existing:
            raise HTTPException(
                status_code=404,
                detail="No registered account found for this email. Complete Registration first.",
            )
        if existing.get("status") == "suspended":
            raise AuthenticationError("Account suspended by university administrator.")
        if req.role and existing.get("role") != req.role:
            raise HTTPException(
                status_code=403,
                detail=f"This email is registered under '{existing.get('role')}'. Use the {existing.get('role')} portal.",
            )
    elif req.purpose == "register":
        if req.role == "admin":
            raise HTTPException(status_code=403, detail="Administrator accounts cannot be self-registered.")
        if existing:
            raise HTTPException(status_code=400, detail="This email is already registered. Sign in instead.")
    elif req.purpose == "reset_password":
        if not existing:
            raise HTTPException(status_code=404, detail="No registered account found for this email address.")

    origin = request.headers.get("origin") or settings.FRONTEND_URL or settings.PUBLIC_BASE_URL
    redirect_to = req.redirect_to or (f"{origin.rstrip('/')}/auth/callback" if origin else None)

    result = email_otp_service.request_otp(clean_email, req.purpose, redirect_to=redirect_to)
    db.record_audit(
        existing["id"] if existing else clean_email,
        f"AUTH_OTP_REQUESTED_{req.purpose.upper()}",
        "identity.otp",
        {"provider": result["provider"]},
    )
    return result


@router.post("/otp/verify")
def verify_email_otp(req: OTPVerifyPayload):
    clean_email = req.email.strip().lower()
    provider_used = email_otp_service.verify_otp(clean_email, req.otp, req.purpose)

    if req.purpose == "login":
        user = db.find_user_by_email(clean_email)
        if not user:
            raise HTTPException(status_code=404, detail="Account no longer exists.")
        if user.get("status") == "suspended":
            raise AuthenticationError("Account suspended by university administrator.")
        if req.role and user.get("role") != req.role:
            raise HTTPException(
                status_code=403,
                detail=f"This email is registered under '{user.get('role')}'. Use the {user.get('role')} portal.",
            )
        user["email_verified"] = True
        db.save()
        db.record_audit(user["id"], "AUTH_OTP_LOGIN_SUCCESS", "identity.sessions", {"provider": provider_used})
        return _issue_session_response(user)

    if req.purpose == "register":
        target_role = req.role or "student"
        if target_role == "admin":
            raise HTTPException(status_code=403, detail="Administrator registration is prohibited.")
        verification_token = create_action_token(clean_email, "email_verified", role=target_role, expires_minutes=20)
        return {
            "status": "verified",
            "provider": provider_used,
            "verification_token": verification_token,
            "email": clean_email,
        }

    reset_token = create_action_token(clean_email, "password_reset", expires_minutes=15)
    return {
        "status": "verified",
        "provider": provider_used,
        "reset_token": reset_token,
        "email": clean_email,
    }


@router.post("/supabase/exchange")
def exchange_supabase_auth(req: SupabaseExchangePayload):
    """Exchange a Supabase Auth Magic Link access_token or token_hash for an institutional portal session."""
    if req.access_token:
        sb_user = email_otp_service.verify_supabase_access_token(req.access_token)
    elif req.token_hash:
        sb_user = email_otp_service.verify_supabase_token_hash(req.token_hash, req.token_type or "magiclink")
    else:
        raise HTTPException(status_code=400, detail="Provide a valid Supabase access_token or token_hash.")

    clean_email = sb_user["email"].strip().lower()
    existing = db.find_user_by_email(clean_email)

    if req.purpose == "register":
        target_role = req.role or "student"
        if target_role == "admin":
            raise HTTPException(status_code=403, detail="Administrator registration is prohibited.")
        if existing:
            existing["email_verified"] = True
            db.save()
            db.record_audit(existing["id"], "AUTH_SUPABASE_LOGIN_SUCCESS", "identity.sessions")
            return _issue_session_response(existing)
        verification_token = create_action_token(clean_email, "email_verified", role=target_role, expires_minutes=20)
        return {
            "status": "needs_registration",
            "email": clean_email,
            "role": target_role,
            "verification_token": verification_token,
        }

    if req.purpose == "reset_password":
        if not existing:
            raise HTTPException(status_code=404, detail="No registered account found for this email address.")
        reset_token = create_action_token(clean_email, "password_reset", expires_minutes=15)
        return {
            "status": "reset_ready",
            "email": clean_email,
            "reset_token": reset_token,
        }

    if not existing:
        if req.role == "admin":
            raise HTTPException(status_code=403, detail="No registered administrator account exists for this email.")
        target_role = req.role or "student"
        verification_token = create_action_token(clean_email, "email_verified", role=target_role, expires_minutes=20)
        return {
            "status": "needs_registration",
            "email": clean_email,
            "role": target_role,
            "verification_token": verification_token,
        }

    if existing.get("status") == "suspended":
        raise AuthenticationError("Account suspended by university administrator.")
    if req.role and existing.get("role") != req.role:
        raise HTTPException(
            status_code=403,
            detail=f"This email is registered under '{existing.get('role')}'. Use the {existing.get('role')} portal.",
        )

    existing["email_verified"] = True
    db.save()
    db.record_audit(existing["id"], "AUTH_SUPABASE_LINK_LOGIN", "identity.sessions")
    return _issue_session_response(existing)


@router.post("/register")
def register(req: RegisterRequest):
    clean_email = req.email.strip().lower()
    if req.role == "admin":
        raise HTTPException(status_code=403, detail="Unrestricted administrator registration is prohibited by institutional policy.")
    if req.role not in ("student", "faculty", "researcher"):
        raise HTTPException(status_code=400, detail="Role must be student, faculty, or researcher.")
    if len(req.password or "") < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long.")

    try:
        token_payload = verify_action_token(req.verification_token, "email_verified")
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid or expired Email OTP verification token.")

    if token_payload.get("email", "").lower() != clean_email:
        raise HTTPException(status_code=400, detail="Email address does not match OTP verification token.")

    if db.find_user_by_email(clean_email):
        raise HTTPException(status_code=400, detail="University email already registered.")

    uid = f"usr-{req.role}-{uuid.uuid4().hex[:8]}"
    now_iso = datetime.now(timezone.utc).isoformat()
    new_user = {
        "id": uid,
        "email": clean_email,
        "password_hash": get_password_hash(req.password),
        "role": req.role,
        "status": "active",
        "email_verified": True,
        "created_at": now_iso,
    }
    new_profile = {
        "name": req.name.strip(),
        "role": req.role,
        "department": req.department.strip(),
        "school": req.school or "School of Engineering",
        "designation": req.designation or f"{req.role.title()} Scholar",
        "research_interests": req.research_interests or [],
        "bio": "",
        "publications_count": 0,
        "isVerified": True,
    }
    if req.identifier:
        new_profile["identifier"] = req.identifier.strip()

    db.users[uid] = new_user
    db.profiles[uid] = new_profile
    db.save()
    db.sync_user_account(new_user, new_profile)
    db.publish_outbox("user.registered", uid, {"email": clean_email, "role": req.role})
    return _issue_session_response(new_user)


@router.post("/password/reset")
def reset_password_with_otp(req: ResetPasswordRequest):
    if len(req.new_password or "") < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters long.")
    try:
        payload = verify_action_token(req.reset_token, "password_reset")
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset verification token.")

    target_email = payload.get("email", "").lower()
    user = db.find_user_by_email(target_email)
    if not user:
        raise HTTPException(status_code=404, detail="Account not found.")

    user["password_hash"] = get_password_hash(req.new_password)
    db.users[user["id"]] = user
    db.save()
    db.sync_user_account(user, db.profiles.get(user["id"], {}))
    db.record_audit(user["id"], "AUTH_PASSWORD_RESET", "identity.users")
    return {"status": "success", "message": "Password updated successfully. You may now sign in."}


@router.post("/password/change")
def change_password(req: ChangePasswordRequest, user: CurrentUser = Depends(get_current_user)):
    user_rec = db.users.get(user.id)
    if not user_rec or not verify_password(req.current_password, user_rec.get("password_hash", "")):
        raise AuthenticationError("Current password is incorrect.")
    if len(req.new_password or "") < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters long.")

    user_rec["password_hash"] = get_password_hash(req.new_password)
    db.users[user.id] = user_rec
    db.save()
    db.sync_user_account(user_rec, db.profiles.get(user.id, {}))
    db.record_audit(user.id, "AUTH_PASSWORD_CHANGED", "identity.users")
    return {"status": "success", "message": "Password changed successfully."}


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
        "avatar": profile.get("avatar", ""),
        "research_interests": profile.get("research_interests", []),
        "publications_count": profile.get("publications_count", 0),
    }


@router.post("/refresh")
def refresh_token(req: RefreshRequest):
    try:
        payload = decode_token(req.refresh_token)
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=400, detail="Invalid token type")
        user_rec = db.users.get(payload["sub"])
        if not user_rec or user_rec.get("status") == "suspended":
            raise HTTPException(status_code=401, detail="Account inactive or missing")
        profile = db.profiles.get(user_rec["id"], {})
        new_access = create_access_token(
            user_rec["id"],
            user_rec["role"],
            email=user_rec["email"],
            name=profile.get("name", "University Member"),
        )
        return {"access_token": new_access, "token_type": "bearer"}
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")


@router.post("/logout")
def logout(user: CurrentUser = Depends(get_current_user)):
    db.record_audit(user.id, "AUTH_LOGOUT", "identity.sessions")
    return {"message": "Logged out successfully"}
