import os
from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    PROJECT_NAME: str = "Chanakya Research Commons"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "local"
    DEBUG: bool = True
    
    # Security & Tokens
    SECRET_KEY: str = "chanakya-university-super-secret-key-dmw-2026-2027"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ]
    
    # Storage & Warehouse Directories
    BASE_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    DATA_DIR: str = os.path.join(BASE_DIR, "data")
    DUCKDB_PATH: str = os.path.join(DATA_DIR, "warehouse.duckdb")
    BRONZE_DIR: str = os.path.join(DATA_DIR, "lakehouse", "bronze")
    SILVER_DIR: str = os.path.join(DATA_DIR, "lakehouse", "silver")
    GOLD_DIR: str = os.path.join(DATA_DIR, "lakehouse", "gold")
    
    # Database Settings: Defaults to local operational SQLite/JSON, or Supabase PostgreSQL
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{os.path.join(DATA_DIR, 'chanakya_operational.db')}")
    
    # Supabase Free Cloud Stack (PostgreSQL + pgvector + Auth)
    SUPABASE_URL: Optional[str] = os.getenv("SUPABASE_URL", None)
    SUPABASE_ANON_KEY: Optional[str] = os.getenv("SUPABASE_ANON_KEY", None)
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = os.getenv("SUPABASE_SERVICE_ROLE_KEY", None)
    
    # Upstash Serverless Redis (Free Tier)
    UPSTASH_REDIS_URL: Optional[str] = os.getenv("UPSTASH_REDIS_URL", None)
    UPSTASH_REDIS_REST_URL: Optional[str] = os.getenv("UPSTASH_REDIS_REST_URL", None)
    UPSTASH_REDIS_REST_TOKEN: Optional[str] = os.getenv("UPSTASH_REDIS_REST_TOKEN", None)
    
    # Cloudflare R2 S3-Compatible Object Storage (Free 10GB/mo)
    R2_ACCOUNT_ID: Optional[str] = os.getenv("R2_ACCOUNT_ID", None)
    R2_ACCESS_KEY_ID: Optional[str] = os.getenv("R2_ACCESS_KEY_ID", None)
    R2_SECRET_ACCESS_KEY: Optional[str] = os.getenv("R2_SECRET_ACCESS_KEY", None)
    R2_BUCKET_NAME: str = os.getenv("R2_BUCKET_NAME", "chanakya-research-papers")
    R2_ENDPOINT_URL: Optional[str] = os.getenv("R2_ENDPOINT_URL", None)

    # Ingestion user agent
    USER_AGENT: str = "ChanakyaResearchCommons/1.0 (academic-project; chanakyauniversity.edu.in)"

settings = Settings()

# Ensure local directories exist
for d in [settings.DATA_DIR, settings.BRONZE_DIR, settings.SILVER_DIR, settings.GOLD_DIR]:
    os.makedirs(d, exist_ok=True)
