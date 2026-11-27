import hashlib
import hmac
import secrets
import smtplib
import time
from email.message import EmailMessage
from typing import Any, Dict, Optional, Tuple
import httpx
from fastapi import HTTPException
from app.config import settings
from app.infrastructure.cache.upstash_cache import cache


class EmailOTPService:
    """Real Email 6-Digit OTP dispatch and verification backed by Upstash Redis, SMTP, Resend, or Supabase Auth."""

    def get_active_provider(self) -> str:
        preferred = (settings.OTP_PROVIDER or "supabase_auth").strip().lower()
        if preferred == "smtp" and settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD:
            return "smtp"
        if preferred == "resend" and settings.RESEND_API_KEY:
            return "resend"
        if settings.SUPABASE_URL and settings.SUPABASE_ANON_KEY:
            return "supabase_auth"
        if settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD:
            return "smtp"
        if settings.RESEND_API_KEY:
            return "resend"
        return "unconfigured"

    @staticmethod
    def _mask_email(email: str) -> str:
        local, _, domain = email.partition("@")
        if len(local) <= 2:
            return f"{local[0]}***@{domain}"
        return f"{local[:2]}***{local[-1]}@{domain}"

    @staticmethod
    def _hash_otp(email: str, purpose: str, otp: str) -> str:
        msg = f"{email.strip().lower()}:{purpose}:{otp.strip()}".encode("utf-8")
        return hmac.new(settings.SECRET_KEY.encode("utf-8"), msg, hashlib.sha256).hexdigest()

    @staticmethod
    def _otp_key(email: str, purpose: str) -> str:
        return f"crc:otp:{purpose}:{email.strip().lower()}"

    @staticmethod
    def _cooldown_key(email: str, purpose: str) -> str:
        return f"crc:otp:cd:{purpose}:{email.strip().lower()}"

    @staticmethod
    def _build_email_bodies(otp: str, purpose: str) -> Tuple[str, str, str]:
        purpose_label = {
            "login": "Sign In Verification Code",
            "register": "Email Verification Code for Account Registration",
            "reset_password": "Password Reset Verification Code",
        }.get(purpose, "Verification Code")

        subject = f"Chanakya Research Commons — {purpose_label} ({otp})"
        expiry_mins = max(1, settings.OTP_EXPIRY_SECONDS // 60)
        text = (
            f"Chanakya Research Commons — Institutional Security\n\n"
            f"Your 6-digit one-time verification code ({purpose_label}): {otp}\n\n"
            f"This code expires in {expiry_mins} minutes. Do not share this code with anyone.\n"
            f"If you did not request this email, you may safely ignore it.\n"
        )
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; color: #0f172a;">
          <div style="font-size: 13px; font-weight: 700; color: #002561; text-transform: uppercase; letter-spacing: 0.05em;">
            Chanakya University · Research Commons
          </div>
          <h2 style="margin: 12px 0 8px; font-size: 20px; color: #002561;">{purpose_label}</h2>
          <p style="font-size: 14px; color: #475569; line-height: 1.5;">
            Enter the 6-digit verification code below to continue. It remains valid for <strong>{expiry_mins} minutes</strong>.
          </p>
          <div style="margin: 20px 0; padding: 16px; background: #f8fafc; border: 1px dashed #94a3b8; border-radius: 10px; text-align: center;">
            <span style="font-family: 'Courier New', monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #002561;">{otp}</span>
          </div>
          <p style="font-size: 12px; color: #64748b; margin-top: 16px;">
            Never share this code. If you did not initiate this request, you can ignore this message safely.
          </p>
        </div>
        """
        return subject, text, html

    def _send_via_smtp(self, recipient: str, otp: str, purpose: str):
        subject, text_body, html_body = self._build_email_bodies(otp, purpose)
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = settings.SMTP_FROM or settings.SMTP_USER
        msg["To"] = recipient
        msg.set_content(text_body)
        msg.add_alternative(html_body, subtype="html")

        if settings.SMTP_PORT == 465 and not settings.SMTP_USE_TLS:
            with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
        else:
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                if settings.SMTP_USE_TLS:
                    server.starttls()
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)

    def _send_via_resend(self, recipient: str, otp: str, purpose: str):
        subject, text_body, html_body = self._build_email_bodies(otp, purpose)
        resp = httpx.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {settings.RESEND_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "from": settings.RESEND_FROM,
                "to": [recipient],
                "subject": subject,
                "text": text_body,
                "html": html_body,
            },
            timeout=12.0,
        )
        if resp.status_code >= 400:
            raise HTTPException(
                status_code=502,
                detail=f"Resend email delivery failed ({resp.status_code}): {resp.text[:160]}",
            )

    def _send_via_supabase_auth(self, recipient: str, redirect_to: Optional[str] = None):
        params = {"redirect_to": redirect_to} if redirect_to else None
        resp = httpx.post(
            f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/otp",
            headers={
                "apikey": settings.SUPABASE_ANON_KEY,
                "Content-Type": "application/json",
            },
            params=params,
            json={"email": recipient, "create_user": True},
            timeout=12.0,
        )
        if resp.status_code == 429:
            raise HTTPException(
                status_code=429,
                detail="Supabase Auth email rate limit reached. Wait a few minutes before requesting another OTP.",
            )
        if resp.status_code >= 400:
            try:
                err_json = resp.json()
                msg = err_json.get("msg") or err_json.get("error_description") or resp.text[:180]
            except Exception:
                msg = resp.text[:180]
            raise HTTPException(
                status_code=502,
                detail=f"Supabase Email OTP dispatch failed ({resp.status_code}): {msg}",
            )

    def _verify_via_supabase_auth(self, email: str, otp: str) -> bool:
        for otp_type in ("email", "signup", "magiclink", "recovery"):
            try:
                resp = httpx.post(
                    f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/verify",
                    headers={
                        "apikey": settings.SUPABASE_ANON_KEY,
                        "Content-Type": "application/json",
                    },
                    json={"email": email, "token": otp.strip(), "type": otp_type},
                    timeout=10.0,
                )
                if resp.status_code == 200:
                    return True
            except Exception:
                continue
        return False

    def verify_supabase_access_token(self, access_token: str) -> Dict[str, Any]:
        if not settings.SUPABASE_URL or not settings.SUPABASE_ANON_KEY:
            raise HTTPException(status_code=503, detail="Supabase Auth is not configured.")
        resp = httpx.get(
            f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/user",
            headers={
                "apikey": settings.SUPABASE_ANON_KEY,
                "Authorization": f"Bearer {access_token.strip()}",
            },
            timeout=10.0,
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid or expired Supabase session token.")
        data = resp.json()
        if not data.get("email"):
            raise HTTPException(status_code=401, detail="Supabase user record does not contain a verified email.")
        return data

    def verify_supabase_token_hash(self, token_hash: str, token_type: str = "magiclink") -> Dict[str, Any]:
        if not settings.SUPABASE_URL or not settings.SUPABASE_ANON_KEY:
            raise HTTPException(status_code=503, detail="Supabase Auth is not configured.")
        candidate_types = []
        for t in (token_type, "magiclink", "email", "signup", "recovery"):
            if t and t not in candidate_types:
                candidate_types.append(t)
        for t in candidate_types:
            try:
                resp = httpx.post(
                    f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/verify",
                    headers={
                        "apikey": settings.SUPABASE_ANON_KEY,
                        "Content-Type": "application/json",
                    },
                    json={"token_hash": token_hash.strip(), "type": t},
                    timeout=10.0,
                )
                if resp.status_code == 200:
                    data = resp.json()
                    user_info = data.get("user") or data
                    if user_info.get("email"):
                        return user_info
            except Exception:
                continue
        raise HTTPException(status_code=401, detail="Invalid or expired Supabase verification link.")

    def request_otp(self, email: str, purpose: str, redirect_to: Optional[str] = None) -> Dict[str, Any]:
        clean_email = email.strip().lower()
        provider = self.get_active_provider()
        if provider == "unconfigured":
            raise HTTPException(
                status_code=503,
                detail="Supabase Auth OTP provider is not configured. Check SUPABASE_URL and SUPABASE_ANON_KEY.",
            )

        cd_key = self._cooldown_key(clean_email, purpose)
        existing_cd = cache.get(cd_key)
        if existing_cd and isinstance(existing_cd, dict):
            rem = int(existing_cd.get("until", 0) - time.time())
            if rem > 0:
                raise HTTPException(
                    status_code=429,
                    detail=f"Please wait {rem}s before requesting another OTP code.",
                )

        otp_key = self._otp_key(clean_email, purpose)
        now = int(time.time())

        if provider in ("smtp", "resend"):
            code = f"{secrets.randbelow(1000000):06d}"
            if provider == "smtp":
                self._send_via_smtp(clean_email, code, purpose)
            else:
                self._send_via_resend(clean_email, code, purpose)

            cache.set(
                otp_key,
                {
                    "provider": provider,
                    "otp_hash": self._hash_otp(clean_email, purpose, code),
                    "expires_at": now + settings.OTP_EXPIRY_SECONDS,
                    "attempts_left": settings.OTP_MAX_ATTEMPTS,
                },
                ttl_seconds=settings.OTP_EXPIRY_SECONDS,
            )
            delivery_note = "Check your email inbox (or Spam folder) for the 6-digit verification code."
        else:
            self._send_via_supabase_auth(clean_email, redirect_to=redirect_to)
            cache.set(
                otp_key,
                {
                    "provider": "supabase_auth",
                    "expires_at": now + settings.OTP_EXPIRY_SECONDS,
                    "attempts_left": settings.OTP_MAX_ATTEMPTS,
                },
                ttl_seconds=settings.OTP_EXPIRY_SECONDS,
            )
            delivery_note = (
                "Sent via Supabase Auth. Enter the 6-8 digit code from your email (or click the verification link in the email)."
            )

        cache.set(cd_key, {"until": now + settings.OTP_COOLDOWN_SECONDS}, ttl_seconds=settings.OTP_COOLDOWN_SECONDS)
        return {
            "status": "sent",
            "provider": provider,
            "masked_email": self._mask_email(clean_email),
            "expires_in": settings.OTP_EXPIRY_SECONDS,
            "cooldown_seconds": settings.OTP_COOLDOWN_SECONDS,
            "message": f"Supabase verification OTP sent to {self._mask_email(clean_email)}.",
            "delivery_note": delivery_note,
        }

    def verify_otp(self, email: str, otp: str, purpose: str) -> str:
        clean_email = email.strip().lower()
        clean_otp = (otp or "").strip()
        if not clean_otp or not (6 <= len(clean_otp) <= 8) or not clean_otp.isdigit():
            raise HTTPException(status_code=400, detail="Enter a valid 6 to 8 digit numeric OTP code.")

        otp_key = self._otp_key(clean_email, purpose)
        record = cache.get(otp_key)

        if not record:
            if self.get_active_provider() == "supabase_auth" and self._verify_via_supabase_auth(clean_email, clean_otp):
                return "supabase_auth"
            raise HTTPException(status_code=400, detail="OTP expired or not requested. Please request a new code.")

        if int(time.time()) > int(record.get("expires_at", 0)):
            cache.delete(otp_key)
            raise HTTPException(status_code=400, detail="OTP has expired. Please request a new 6-digit code.")

        attempts_left = int(record.get("attempts_left", 0))
        if attempts_left <= 0:
            cache.delete(otp_key)
            raise HTTPException(status_code=429, detail="Maximum OTP verification attempts exceeded. Request a new code.")

        provider = record.get("provider", "smtp")
        if provider == "supabase_auth":
            if self._verify_via_supabase_auth(clean_email, clean_otp):
                cache.delete(otp_key)
                return "supabase_auth"
        else:
            expected_hash = self._hash_otp(clean_email, purpose, clean_otp)
            if hmac.compare_digest(expected_hash, record.get("otp_hash", "")):
                cache.delete(otp_key)
                return provider

        # Decrement remaining attempts on wrong code
        remaining = attempts_left - 1
        if remaining <= 0:
            cache.delete(otp_key)
            raise HTTPException(status_code=429, detail="Maximum OTP verification attempts exceeded. Request a new code.")

        record["attempts_left"] = remaining
        ttl = max(30, int(record["expires_at"]) - int(time.time()))
        cache.set(otp_key, record, ttl_seconds=ttl)
        raise HTTPException(status_code=401, detail=f"Invalid OTP code. {remaining} attempt(s) remaining.")


email_otp_service = EmailOTPService()
