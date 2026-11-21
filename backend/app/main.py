import time
import uuid
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api.v1.router import api_v1_router
from app.core.exceptions import ChanakyaException

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Production-oriented Backend Data Platform & REST API for Chanakya Research Commons.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request ID & Performance Tracing Middleware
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

# Standardized Error Contract Handler (Section 26.10)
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
                "details": exc.details
            }
        }
    )

# Include API v1
app.include_router(api_v1_router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "institution": "Chanakya University, Bangalore",
        "system": "Chanakya Research Commons API",
        "version": "1.0.0",
        "status": "OPERATIONAL",
        "docs": "/docs",
        "api_v1": settings.API_V1_STR
    }

@app.get("/health")
def health_check():
    return {
        "status": "HEALTHY",
        "operational_db": "ONLINE",
        "warehouse_duckdb": "ONLINE",
        "lakehouse_parquet": "ONLINE",
        "roles_supported": ["student", "faculty", "researcher", "admin"],
        "subsystems": ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
