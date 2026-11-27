import os
import uuid
from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile
from pydantic import BaseModel
from app.config import settings
from app.core.permissions import CurrentUser, get_current_user, require_role
from app.infrastructure.database.repository import db
from app.infrastructure.storage.r2_storage import r2_storage
from warehouse.duckdb.warehouse_engine import warehouse

router = APIRouter(prefix="/storage", tags=["Cloudflare R2 Object Storage"])

ALLOWED_FOLDERS = {"photos", "papers", "avatars", "news", "datasets", "lakehouse"}
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"}
ALLOWED_DOC_TYPES = {
    "application/pdf",
    "text/csv",
    "application/json",
    "application/vnd.apache.parquet",
    "application/octet-stream",
}


class PresignUploadRequest(BaseModel):
    filename: str
    content_type: str = "application/pdf"
    folder: str = "papers"


@router.get("/status")
def storage_status(verify: bool = Query(False)):
    """Inspect Cloudflare R2 object storage configuration and optional remote bucket connectivity."""
    return r2_storage.get_status(verify_remote=verify)


@router.post("/upload")
async def upload_object(
    file: UploadFile = File(...),
    folder: str = Form("photos"),
    caption: Optional[str] = Form(None),
    user: CurrentUser = Depends(get_current_user),
) -> Dict[str, Any]:
    """Upload images or research documents (PDF/CSV/JSON) to Cloudflare R2 (or local fallback)."""
    clean_folder = (folder or "photos").strip("/ ").lower()
    if clean_folder not in ALLOWED_FOLDERS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported folder '{clean_folder}'. Allowed: {sorted(ALLOWED_FOLDERS)}",
        )

    content_type = (file.content_type or "application/octet-stream").lower()
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds maximum 10MB upload limit.")

    if content_type in ALLOWED_IMAGE_TYPES:
        try:
            meta = r2_storage.upload_image(
                content,
                file.filename or "upload.jpg",
                content_type=content_type,
                folder=clean_folder,
            )
            if caption:
                meta["caption"] = caption
            return meta
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    if content_type not in ALLOWED_DOC_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported content type '{content_type}'. Allowed images or PDF/CSV/JSON/Parquet.",
        )

    safe_name = (file.filename or "document.pdf").replace(" ", "_").replace("/", "_")
    object_key = f"{clean_folder}/{uuid.uuid4().hex[:10]}_{safe_name}"
    url = r2_storage.upload_file(content, object_key, content_type=content_type)
    return {
        "id": f"obj-{uuid.uuid4().hex[:8]}",
        "url": url,
        "object_key": object_key,
        "storage_provider": "cloudflare_r2" if r2_storage.is_configured else "local_fallback",
        "filename": file.filename or safe_name,
        "size": len(content),
        "content_type": content_type,
        "uploaded_by": user.id,
    }


@router.post("/presign-upload")
def create_presigned_upload(
    req: PresignUploadRequest,
    user: CurrentUser = Depends(get_current_user),
) -> Dict[str, Any]:
    """Generate an S3v4 presigned PUT URL for direct browser-to-Cloudflare-R2 upload."""
    clean_folder = (req.folder or "papers").strip("/ ").lower()
    if clean_folder not in ALLOWED_FOLDERS:
        raise HTTPException(status_code=400, detail=f"Invalid folder '{clean_folder}'.")
    return r2_storage.create_presigned_upload_url(
        filename=req.filename,
        content_type=req.content_type,
        folder=clean_folder,
    )


@router.get("/objects/{object_key:path}")
def stream_object(object_key: str):
    """Serve an uploaded object directly from Cloudflare R2 or local fallback."""
    if ".." in object_key:
        raise HTTPException(status_code=400, detail="Invalid object key.")
    data, content_type = r2_storage.get_object(object_key)
    if data is None:
        raise HTTPException(status_code=404, detail="Object not found in Cloudflare R2 or fallback storage.")
    return Response(
        content=data,
        media_type=content_type,
        headers={"Cache-Control": "public, max-age=31536000"},
    )


@router.get("/list")
def list_stored_objects(
    prefix: str = Query(""),
    limit: int = Query(100, ge=1, le=500),
    admin: CurrentUser = Depends(require_role(["admin"])),
):
    """List objects stored in Cloudflare R2 bucket or fallback store (Admin only)."""
    items = r2_storage.list_objects(prefix=prefix, limit=limit)
    return {
        "provider": "cloudflare_r2" if r2_storage.is_configured else "local_fallback",
        "count": len(items),
        "items": items,
    }


@router.post("/sync-lakehouse")
def sync_lakehouse_to_r2(admin: CurrentUser = Depends(require_role(["admin"]))):
    """Export DuckDB Gold Parquet marts + operational snapshot and sync to Cloudflare R2."""
    warehouse.export_lakehouse_parquet()
    uploaded_gold = r2_storage.sync_directory(settings.GOLD_DIR, "lakehouse/gold")

    backup_url = None
    if os.path.exists(db.db_file):
        with open(db.db_file, "rb") as f:
            backup_url = r2_storage.upload_file(
                f.read(),
                "backups/operational_store.json",
                content_type="application/json",
            )

    return {
        "status": "SUCCESS",
        "provider": "cloudflare_r2" if r2_storage.is_configured else "local_fallback",
        "gold_parquet_objects": uploaded_gold,
        "operational_backup_url": backup_url,
    }
