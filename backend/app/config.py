import os
import json
import shutil
from typing import List, Optional
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _is_dir_writable(path: str) -> bool:
    try:
        os.makedirs(path, exist_ok=True)
        probe = os.path.join(path, ".write_probe")
        with open(probe, "w") as f:
            f.write("ok")
        os.remove(probe)
        return True
    except OSError:
        return False


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    PROJECT_NAME: str = "Chanakya Research Commons"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "local")
    DEBUG: bool = os.getenv("DEBUG", "true").lower() == "true"

    # Platform Detection (Vercel Serverless / Render Container / Local)
    IS_SERVERLESS: bool = bool(os.getenv("VERCEL") or os.getenv("AWS_LAMBDA_FUNCTION_NAME"))
    IS_RENDER: bool = bool(os.getenv("RENDER") or os.getenv("RENDER_EXTERNAL_URL"))

    # Security & Tokens
    SECRET_KEY: str = os.getenv("SECRET_KEY", "chanakya-university-super-secret-key-dmw-2026-2027")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Public URLs & CORS (supports comma-separated string, JSON array, Vercel preview URLs & Render)
    FRONTEND_URL: Optional[str] = os.getenv("FRONTEND_URL", None)
    PUBLIC_BASE_URL: Optional[str] = (
        os.getenv("PUBLIC_BASE_URL")
        or os.getenv("RENDER_EXTERNAL_URL")
        or (f"https://{os.getenv('VERCEL_URL')}" if os.getenv("VERCEL_URL") else None)
    )
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    BACKEND_CORS_ORIGIN_REGEX: Optional[str] = os.getenv(
        "BACKEND_CORS_ORIGIN_REGEX",
        r"https://.*\.(vercel\.app|onrender\.com)$",
    )

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def _assemble_cors_origins(cls, v):
        if isinstance(v, str):
            s = v.strip()
            if s.startswith("["):
                return json.loads(s)
            return [origin.strip() for origin in s.split(",") if origin.strip()]
        return v

    # Storage & Warehouse Directories
    BASE_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    SEED_DATA_DIR: str = os.path.join(BASE_DIR, "data")
    DATA_DIR: str = os.getenv("DATA_DIR") or SEED_DATA_DIR
    DUCKDB_PATH: str = os.getenv("DUCKDB_PATH") or os.path.join(DATA_DIR, "warehouse.duckdb")
    BRONZE_DIR: str = os.path.join(DATA_DIR, "lakehouse", "bronze")
    SILVER_DIR: str = os.path.join(DATA_DIR, "lakehouse", "silver")
    GOLD_DIR: str = os.path.join(DATA_DIR, "lakehouse", "gold")

    # Database Settings: Defaults to local operational SQLite/JSON, or Supabase PostgreSQL
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{os.path.join(SEED_DATA_DIR, 'chanakya_operational.db')}",
    )

    # Supabase Free Cloud Stack (PostgreSQL + pgvector + Auth)
    SUPABASE_URL: Optional[str] = os.getenv("SUPABASE_URL", None)
    SUPABASE_ANON_KEY: Optional[str] = os.getenv("SUPABASE_ANON_KEY", None)
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = os.getenv("SUPABASE_SERVICE_ROLE_KEY", None)

    # Upstash Serverless Redis (Free Tier)
    UPSTASH_REDIS_URL: Optional[str] = os.getenv("UPSTASH_REDIS_URL", None)
    UPSTASH_REDIS_REST_URL: Optional[str] = os.getenv("UPSTASH_REDIS_REST_URL", None)
    UPSTASH_REDIS_REST_TOKEN: Optional[str] = os.getenv("UPSTASH_REDIS_REST_TOKEN", None)

    # Cloudflare R2 S3-Compatible Object Storage (Free 10GB/mo, zero egress)
    R2_ACCOUNT_ID: Optional[str] = os.getenv("R2_ACCOUNT_ID", None)
    R2_ACCESS_KEY_ID: Optional[str] = os.getenv("R2_ACCESS_KEY_ID", None)
    R2_SECRET_ACCESS_KEY: Optional[str] = os.getenv("R2_SECRET_ACCESS_KEY", None)
    R2_BUCKET_NAME: str = os.getenv("R2_BUCKET_NAME", "chanakya-research-papers")
    R2_ENDPOINT_URL: Optional[str] = os.getenv("R2_ENDPOINT_URL", None)
    R2_PUBLIC_URL: Optional[str] = os.getenv("R2_PUBLIC_URL", None)

    # Real Email & Mail OTP Delivery (Supabase Auth OTP Primary / SMTP / Resend)
    OTP_PROVIDER: str = os.getenv("OTP_PROVIDER", "supabase_auth")
    SMTP_HOST: Optional[str] = os.getenv("SMTP_HOST", None)
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: Optional[str] = os.getenv("SMTP_USER", None)
    SMTP_PASSWORD: Optional[str] = os.getenv("SMTP_PASSWORD", None)
    SMTP_FROM: Optional[str] = os.getenv("SMTP_FROM", None)
    SMTP_USE_TLS: bool = os.getenv("SMTP_USE_TLS", "true").lower() == "true"
    RESEND_API_KEY: Optional[str] = os.getenv("RESEND_API_KEY", None)
    RESEND_FROM: Optional[str] = os.getenv("RESEND_FROM", "Chanakya Research Commons <onboarding@resend.dev>")
    OTP_EXPIRY_SECONDS: int = int(os.getenv("OTP_EXPIRY_SECONDS", "600"))
    OTP_COOLDOWN_SECONDS: int = int(os.getenv("OTP_COOLDOWN_SECONDS", "30"))
    OTP_MAX_ATTEMPTS: int = int(os.getenv("OTP_MAX_ATTEMPTS", "5"))

    # Ingestion user agent
    USER_AGENT: str = "ChanakyaResearchCommons/1.0 (academic-project; chanakyauniversity.edu.in)"

    # Free-Tier AI Research Agent Providers (F8 Grounded RAG)
    GEMINI_API_KEY: Optional[str] = os.getenv("GEMINI_API_KEY", None)
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-flash-lite-latest")
    GROQ_API_KEY: Optional[str] = os.getenv("GROQ_API_KEY", None)
    GROQ_MODEL: str = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
    OPENROUTER_API_KEY: Optional[str] = os.getenv("OPENROUTER_API_KEY", None)
    OPENROUTER_MODEL: str = os.getenv("OPENROUTER_MODEL", "meta-llama/llama-3.3-70b-instruct:free")
    POLLINATIONS_MODEL: str = os.getenv("POLLINATIONS_MODEL", "openai-fast")
    FREE_AI_FALLBACK_ENABLED: bool = os.getenv("FREE_AI_FALLBACK_ENABLED", "true").lower() == "true"


settings = Settings()

# Normalize CORS origins to include FRONTEND_URL / PUBLIC_BASE_URL if set
for extra_origin in (settings.FRONTEND_URL, settings.PUBLIC_BASE_URL):
    if extra_origin and extra_origin.rstrip("/") not in settings.BACKEND_CORS_ORIGINS:
        settings.BACKEND_CORS_ORIGINS.append(extra_origin.rstrip("/"))

# Handle read-only serverless environments (e.g. Vercel /var/task -> /tmp/chanakya_data)
if settings.IS_SERVERLESS or not _is_dir_writable(settings.DATA_DIR):
    writable_root = os.getenv("WRITABLE_DATA_DIR", "/tmp/chanakya_data")
    os.makedirs(writable_root, exist_ok=True)
    if writable_root != settings.SEED_DATA_DIR:
        for fname in ("operational_store.json", "warehouse.duckdb"):
            src = os.path.join(settings.SEED_DATA_DIR, fname)
            dst = os.path.join(writable_root, fname)
            if os.path.exists(src) and not os.path.exists(dst):
                try:
                    shutil.copy2(src, dst)
                except OSError:
                    pass
    settings.DATA_DIR = writable_root
    settings.DUCKDB_PATH = os.path.join(writable_root, "warehouse.duckdb")
    settings.BRONZE_DIR = os.path.join(writable_root, "lakehouse", "bronze")
    settings.SILVER_DIR = os.path.join(writable_root, "lakehouse", "silver")
    settings.GOLD_DIR = os.path.join(writable_root, "lakehouse", "gold")
elif not os.path.isabs(settings.DUCKDB_PATH):
    settings.DUCKDB_PATH = os.path.join(settings.BASE_DIR, settings.DUCKDB_PATH)

for d in [settings.DATA_DIR, settings.BRONZE_DIR, settings.SILVER_DIR, settings.GOLD_DIR]:
    os.makedirs(d, exist_ok=True)
