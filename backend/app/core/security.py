import hashlib
import os
import hmac
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
import jwt
from app.config import settings


def get_password_hash(password: str) -> str:
    """Generate salted PBKDF2-HMAC-SHA256 password hash."""
    salt = os.urandom(16).hex()
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return f"{salt}${key.hex()}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against salted PBKDF2 hash."""
    if not hashed_password or "$" not in hashed_password:
        return False
    salt, key_hex = hashed_password.split("$", 1)
    test_key = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return hmac.compare_digest(test_key.hex(), key_hex)


def create_access_token(
    subject: str,
    role: str,
    email: Optional[str] = None,
    name: Optional[str] = None,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Generate signed JWT access token with role, subject, email, and name."""
    now = datetime.now(timezone.utc)
    expire = now + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    payload: Dict[str, Any] = {
        "sub": str(subject),
        "role": str(role),
        "iat": now,
        "exp": expire,
        "type": "access",
    }
    if email:
        payload["email"] = email
    if name:
        payload["name"] = name
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(subject: str, role: str) -> str:
    """Generate signed JWT refresh token."""
    now = datetime.now(timezone.utc)
    expire = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {
        "sub": str(subject),
        "role": str(role),
        "iat": now,
        "exp": expire,
        "type": "refresh",
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_action_token(email: str, purpose: str, role: str = "student", expires_minutes: int = 15) -> str:
    """Generate short-lived signed token after Email OTP verification (registration / reset)."""
    now = datetime.now(timezone.utc)
    payload = {
        "email": email.strip().lower(),
        "purpose": purpose,
        "role": role,
        "iat": now,
        "exp": now + timedelta(minutes=expires_minutes),
        "type": "otp_action",
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def verify_action_token(token: str, expected_purpose: str) -> Dict[str, Any]:
    """Decode and verify a short-lived Email OTP action token."""
    payload = decode_token(token)
    if payload.get("type") != "otp_action" or payload.get("purpose") != expected_purpose:
        raise jwt.InvalidTokenError("Invalid or mismatched verification token purpose")
    return payload


def decode_token(token: str) -> Dict[str, Any]:
    """Decode and validate signature of JWT token."""
    return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
