import os
import threading
import time
import uuid
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from app.api.v1.router import api_v1_router
from app.config import settings
from app.core.exceptions import ChanakyaException
from app.infrastructure.storage.r2_storage import r2_storage
from warehouse.duckdb.warehouse_engine import warehouse


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        warehouse.ensure_populated()
    except Exception as e:
        print(f"[Startup] Warehouse auto-hydration note: {e}")

    if not settings.IS_SERVERLESS:
        try:
            from app.services.official_sync_service import official_sync

            def periodic_sync_worker():
                print("[OfficialSync] Background news synchronization worker started.")
                while True:
                    try:
                        official_sync.sync_official_news()
                    except Exception as e:
                        print(f"[OfficialSync] Worker iteration error: {e}")
                    time.sleep(900)

            threading.Thread(target=periodic_sync_worker, daemon=True).start()
        except Exception as e:
            print(f"[Startup] Official news sync warning: {e}")
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Production-oriented Backend Data Platform & REST API for Chanakya Research Commons.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS Middleware (supports explicit origins + Vercel/Render regex)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_origin_regex=settings.BACKEND_CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_process_time_and_request_id(request: Request, call_next):
    req_id = request.headers.get("X-Request-ID", f"req-{uuid.uuid4().hex[:12]}")
    request.state.request_id = req_id
    start_time = time.time()

    response = await call_next(request)

    process_time = round((time.time() - start_time) * 1000, 2)
    response.headers["X-Request-ID"] = req_id
    response.headers["X-Process-Time-Ms"] = str(process_time)
    return response


@app.exception_handler(ChanakyaException)
async def chanakya_exception_handler(request: Request, exc: ChanakyaException):
    req_id = getattr(request.state, "request_id", f"req-{uuid.uuid4().hex[:12]}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": exc.code,
                "message": exc.message,
                "request_id": req_id,
                "details": exc.details,
            }
        },
    )


# Include API v1
app.include_router(api_v1_router, prefix=settings.API_V1_STR)

# Static file serving for photos & documents (local fallback for Cloudflare R2)
fallback_storage_dir = os.path.join(settings.DATA_DIR, "storage_r2_fallback")
os.makedirs(fallback_storage_dir, exist_ok=True)
app.mount("/storage/local", StaticFiles(directory=fallback_storage_dir), name="storage")


@app.get("/")
def root():
    return {
        "institution": "Chanakya University, Bangalore",
        "system": "Chanakya Research Commons API",
        "version": "1.0.0",
        "status": "OPERATIONAL",
        "docs": "/docs",
        "api_v1": settings.API_V1_STR,
        "object_storage": "cloudflare_r2" if r2_storage.is_configured else "local_fallback",
    }


@app.get("/health")
def health_check():
    return {
        "status": "HEALTHY",
        "operational_db": "ONLINE",
        "warehouse_duckdb": "ONLINE",
        "lakehouse_parquet": "ONLINE",
        "object_storage": r2_storage.get_status()["provider"],
        "roles_supported": ["student", "faculty", "researcher", "admin"],
        "subsystems": ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9"],
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")), reload=True)
