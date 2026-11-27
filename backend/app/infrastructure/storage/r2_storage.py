import mimetypes
import os
import uuid
from typing import Any, Dict, List, Optional, Tuple
from app.config import settings


class CloudflareR2Storage:
    """Cloudflare R2 Object Storage adapter (S3-compatible, zero egress fees) with local filesystem fallback."""

    def __init__(self):
        self.account_id = settings.R2_ACCOUNT_ID
        self.access_key = settings.R2_ACCESS_KEY_ID
        self.secret_key = settings.R2_SECRET_ACCESS_KEY
        self.bucket_name = settings.R2_BUCKET_NAME
        self.endpoint_url = settings.R2_ENDPOINT_URL or (
            f"https://{self.account_id}.r2.cloudflarestorage.com" if self.account_id else None
        )
        self.public_url = settings.R2_PUBLIC_URL
        self.local_storage_dir = os.path.join(settings.DATA_DIR, "storage_r2_fallback")
        os.makedirs(self.local_storage_dir, exist_ok=True)
        self.is_configured = bool(
            (self.endpoint_url or self.account_id) and self.access_key and self.secret_key and self.bucket_name
        )

    def _get_s3_client(self):
        import boto3
        from botocore.config import Config

        return boto3.client(
            "s3",
            endpoint_url=self.endpoint_url,
            aws_access_key_id=self.access_key,
            aws_secret_access_key=self.secret_key,
            region_name="auto",
            config=Config(signature_version="s3v4"),
        )

    def _build_backend_url(self, relative_path: str) -> str:
        rel = relative_path if relative_path.startswith("/") else f"/{relative_path}"
        if settings.PUBLIC_BASE_URL:
            return f"{settings.PUBLIC_BASE_URL.rstrip('/')}{rel}"
        if settings.ENVIRONMENT == "local" and not settings.IS_SERVERLESS and not settings.IS_RENDER:
            return f"http://localhost:8000{rel}"
        return rel

    def build_r2_access_url(self, object_key: str) -> str:
        clean_key = object_key.lstrip("/")
        if self.public_url:
            return f"{self.public_url.rstrip('/')}/{clean_key}"
        return self._build_backend_url(f"{settings.API_V1_STR}/storage/objects/{clean_key}")

    def extract_object_key(self, url_or_key: str) -> str:
        if not url_or_key:
            return ""
        clean = url_or_key.strip()
        if self.public_url and clean.startswith(self.public_url.rstrip("/") + "/"):
            return clean[len(self.public_url.rstrip("/")) + 1 :].lstrip("/")
        api_marker = f"{settings.API_V1_STR}/storage/objects/"
        if api_marker in clean:
            return clean.split(api_marker, 1)[-1].lstrip("/")
        if "/storage/objects/" in clean:
            return clean.split("/storage/objects/", 1)[-1].lstrip("/")
        if "/storage/local/" in clean:
            return clean.split("/storage/local/", 1)[-1].lstrip("/")
        if f"/{self.bucket_name}/" in clean:
            return clean.split(f"/{self.bucket_name}/", 1)[-1].lstrip("/")
        return clean.lstrip("/")

    def upload_file(self, file_bytes: bytes, object_key: str, content_type: str = "application/pdf") -> str:
        """Upload file to Cloudflare R2 or local fallback storage and return browser-accessible URL."""
        clean_key = object_key.lstrip("/")
        if self.is_configured:
            try:
                s3 = self._get_s3_client()
                s3.put_object(
                    Bucket=self.bucket_name,
                    Key=clean_key,
                    Body=file_bytes,
                    ContentType=content_type or "application/octet-stream",
                )
                return self.build_r2_access_url(clean_key)
            except Exception as e:
                print(f"[CloudflareR2] Upload failed, falling back to local disk: {e}")

        dest_filename = clean_key.replace("/", "_")
        dest_path = os.path.join(self.local_storage_dir, dest_filename)
        with open(dest_path, "wb") as f:
            f.write(file_bytes)
        return self._build_backend_url(f"/storage/local/{dest_filename}")

    def upload_image(self, file_bytes: bytes, filename: str, content_type: str = "image/jpeg", folder: str = "photos") -> Dict[str, Any]:
        """Validate image with Pillow, generate optimized 400x400 thumbnail, and upload to Cloudflare R2."""
        from io import BytesIO
        from PIL import Image

        try:
            im = Image.open(BytesIO(file_bytes))
            im.verify()
            im = Image.open(BytesIO(file_bytes))
            width, height = im.size
        except Exception as e:
            raise ValueError(f"Invalid image format or corrupted binary payload: {e}")

        safe_name = filename.replace(" ", "_").replace("/", "_")
        unique_key = f"img_{uuid.uuid4().hex[:10]}_{safe_name}"
        clean_folder = folder.strip("/ ") or "photos"
        object_key = f"{clean_folder}/{unique_key}"

        url = self.upload_file(file_bytes, object_key, content_type=content_type)

        # Generate optimized thumbnail (max 400x400)
        thumbnail_url = url
        thumb_key = f"{clean_folder}/thumbs/thumb_{unique_key}"
        try:
            thumb_im = Image.open(BytesIO(file_bytes))
            thumb_im.thumbnail((400, 400))
            thumb_buf = BytesIO()
            clean_ct = (content_type or "image/jpeg").lower()
            if "png" in clean_ct:
                thumb_im.save(thumb_buf, format="PNG", optimize=True)
                thumb_ct = "image/png"
            elif "webp" in clean_ct:
                thumb_im.save(thumb_buf, format="WEBP", quality=80)
                thumb_ct = "image/webp"
            else:
                thumb_im.convert("RGB").save(thumb_buf, format="JPEG", quality=80)
                thumb_ct = "image/jpeg"

            thumb_bytes = thumb_buf.getvalue()
            thumbnail_url = self.upload_file(thumb_bytes, thumb_key, content_type=thumb_ct)
        except Exception as e:
            print(f"[R2Storage] Thumbnail generation note: {e}")

        return {
            "id": f"img-{uuid.uuid4().hex[:8]}",
            "url": url,
            "thumbnail_url": thumbnail_url,
            "object_key": object_key,
            "storage_provider": "cloudflare_r2" if self.is_configured else "local_fallback",
            "filename": filename,
            "size": len(file_bytes),
            "width": width,
            "height": height,
            "content_type": content_type,
        }

    def delete_file(self, object_key: str):
        """Delete file from Cloudflare R2 and local fallback storage, accepting either key or URL."""
        if not object_key:
            return

        clean_key = self.extract_object_key(object_key)

        if self.is_configured and clean_key:
            try:
                s3 = self._get_s3_client()
                s3.delete_object(Bucket=self.bucket_name, Key=clean_key)
            except Exception as e:
                print(f"[CloudflareR2] Delete failed: {e}")

        for candidate in {clean_key, clean_key.replace("/", "_")}:
            if not candidate:
                continue
            dest_path = os.path.join(self.local_storage_dir, candidate)
            if os.path.exists(dest_path) and os.path.isfile(dest_path):
                try:
                    os.remove(dest_path)
                except Exception:
                    pass

    def download_file(self, object_key: str) -> Optional[bytes]:
        """Download raw bytes from Cloudflare R2 or local fallback storage."""
        data, _ = self.get_object(object_key)
        return data

    def get_object(self, url_or_key: str) -> Tuple[Optional[bytes], str]:
        """Fetch object bytes + inferred MIME type from Cloudflare R2 or local fallback."""
        clean_key = self.extract_object_key(url_or_key)
        if not clean_key:
            return None, "application/octet-stream"

        guessed_ct, _ = mimetypes.guess_type(clean_key)
        default_ct = guessed_ct or "application/octet-stream"

        if self.is_configured:
            try:
                s3 = self._get_s3_client()
                response = s3.get_object(Bucket=self.bucket_name, Key=clean_key)
                ct = response.get("ContentType") or default_ct
                return response["Body"].read(), ct
            except Exception as e:
                print(f"[CloudflareR2] Object fetch note ({clean_key}): {e}")

        for candidate in (clean_key.replace("/", "_"), clean_key):
            dest_path = os.path.join(self.local_storage_dir, candidate)
            if os.path.exists(dest_path) and os.path.isfile(dest_path):
                with open(dest_path, "rb") as f:
                    return f.read(), default_ct
        return None, default_ct

    def create_presigned_upload_url(
        self,
        filename: str,
        content_type: str = "application/pdf",
        folder: str = "papers",
        expires_in: int = 3600,
    ) -> Dict[str, Any]:
        """Generate an AWS SigV4 presigned PUT URL for direct browser-to-Cloudflare-R2 upload."""
        safe_name = filename.replace(" ", "_").replace("/", "_")
        clean_folder = folder.strip("/ ") or "papers"
        object_key = f"{clean_folder}/{uuid.uuid4().hex[:10]}_{safe_name}"

        if not self.is_configured:
            return {
                "supported": False,
                "provider": "local_fallback",
                "object_key": object_key,
                "fallback_upload_endpoint": f"{settings.API_V1_STR}/storage/upload",
                "message": "Cloudflare R2 credentials are not set; use multipart /storage/upload fallback.",
            }

        s3 = self._get_s3_client()
        upload_url = s3.generate_presigned_url(
            ClientMethod="put_object",
            Params={
                "Bucket": self.bucket_name,
                "Key": object_key,
                "ContentType": content_type or "application/octet-stream",
            },
            ExpiresIn=expires_in,
        )
        return {
            "supported": True,
            "provider": "cloudflare_r2",
            "method": "PUT",
            "upload_url": upload_url,
            "object_key": object_key,
            "public_url": self.build_r2_access_url(object_key),
            "content_type": content_type,
            "expires_in": expires_in,
        }

    def list_objects(self, prefix: str = "", limit: int = 100) -> List[Dict[str, Any]]:
        """List stored objects from Cloudflare R2 or local fallback directory."""
        if self.is_configured:
            try:
                s3 = self._get_s3_client()
                resp = s3.list_objects_v2(
                    Bucket=self.bucket_name,
                    Prefix=prefix.lstrip("/"),
                    MaxKeys=limit,
                )
                items = []
                for obj in resp.get("Contents", []):
                    key = obj["Key"]
                    items.append({
                        "key": key,
                        "size": obj.get("Size", 0),
                        "last_modified": obj["LastModified"].isoformat() if obj.get("LastModified") else None,
                        "url": self.build_r2_access_url(key),
                        "provider": "cloudflare_r2",
                    })
                return items
            except Exception as e:
                print(f"[CloudflareR2] list_objects error: {e}")

        items = []
        if os.path.exists(self.local_storage_dir):
            norm_prefix = prefix.lstrip("/").replace("/", "_")
            for fname in sorted(os.listdir(self.local_storage_dir)):
                if norm_prefix and not fname.startswith(norm_prefix):
                    continue
                fpath = os.path.join(self.local_storage_dir, fname)
                if os.path.isfile(fpath):
                    items.append({
                        "key": fname,
                        "size": os.path.getsize(fpath),
                        "last_modified": None,
                        "url": self._build_backend_url(f"/storage/local/{fname}"),
                        "provider": "local_fallback",
                    })
                if len(items) >= limit:
                    break
        return items

    def sync_directory(self, local_dir: str, key_prefix: str) -> List[Dict[str, Any]]:
        """Upload every file in a local directory (e.g., Gold Parquet or backups) to R2/storage."""
        uploaded = []
        if not os.path.exists(local_dir):
            return uploaded
        for fname in sorted(os.listdir(local_dir)):
            fpath = os.path.join(local_dir, fname)
            if not os.path.isfile(fpath):
                continue
            with open(fpath, "rb") as f:
                raw = f.read()
            ct, _ = mimetypes.guess_type(fname)
            obj_key = f"{key_prefix.strip('/')}/{fname}"
            url = self.upload_file(raw, obj_key, content_type=ct or "application/octet-stream")
            uploaded.append({"key": obj_key, "size": len(raw), "url": url})
        return uploaded

    def get_status(self, verify_remote: bool = False) -> Dict[str, Any]:
        """Return diagnostic status of Cloudflare R2 configuration and optional live connectivity check."""
        local_count = len([f for f in os.listdir(self.local_storage_dir) if os.path.isfile(os.path.join(self.local_storage_dir, f))]) if os.path.exists(self.local_storage_dir) else 0
        status: Dict[str, Any] = {
            "provider": "cloudflare_r2" if self.is_configured else "local_fallback",
            "configured": self.is_configured,
            "bucket_name": self.bucket_name,
            "endpoint_configured": bool(self.endpoint_url),
            "public_url_configured": bool(self.public_url),
            "local_fallback_files": local_count,
        }
        if verify_remote and self.is_configured:
            try:
                s3 = self._get_s3_client()
                s3.head_bucket(Bucket=self.bucket_name)
                status["remote_reachable"] = True
            except Exception as e:
                status["remote_reachable"] = False
                status["remote_error"] = str(e)
        return status


# Global singleton
r2_storage = CloudflareR2Storage()
