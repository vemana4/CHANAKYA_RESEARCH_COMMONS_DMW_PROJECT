import os
from typing import List
from pydantic_settings import BaseSettings
from pydantic import Field

class Settings(BaseSettings):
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
    
    # Database Settings (PostgreSQL or Embedded SQLite for local dev)
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{os.path.join(DATA_DIR, 'chanakya_operational.db')}")
    
    # Ingestion rate limits & user agent
    USER_AGENT: str = "ChanakyaResearchCommons/1.0 (academic-project; chanakyauniversity.edu.in)"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()

# Ensure directories exist
for d in [settings.DATA_DIR, settings.BRONZE_DIR, settings.SILVER_DIR, settings.GOLD_DIR]:
    os.makedirs(d, exist_ok=True)
