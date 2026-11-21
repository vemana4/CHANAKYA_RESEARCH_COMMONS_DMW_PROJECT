import os
from typing import Optional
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
        self.local_storage_dir = os.path.join(settings.DATA_DIR, "storage_r2_fallback")
        os.makedirs(self.local_storage_dir, exist_ok=True)
        self.is_configured = bool(self.account_id and self.access_key and self.secret_key)

    def upload_file(self, file_bytes: bytes, object_key: str, content_type: str = "application/pdf") -> str:
        """Upload file to Cloudflare R2 or local fallback storage."""
        if self.is_configured:
            try:
                import boto3
                s3 = boto3.client(
                    "s3",
                    endpoint_url=self.endpoint_url,
                    aws_access_key_id=self.access_key,
                    aws_secret_access_key=self.secret_key,
                    region_name="auto"
                )
                s3.put_object(
                    Bucket=self.bucket_name,
                    Key=object_key,
                    Body=file_bytes,
                    ContentType=content_type
                )
                return f"{self.endpoint_url}/{self.bucket_name}/{object_key}"
            except Exception as e:
                print(f"[CloudflareR2] Upload failed, falling back to local disk: {e}")

        # Local storage fallback
        dest_path = os.path.join(self.local_storage_dir, object_key.replace("/", "_"))
        with open(dest_path, "wb") as f:
            f.write(file_bytes)
        return f"/storage/local/{object_key}"

    def download_file(self, object_key: str) -> Optional[bytes]:
        """Download file from Cloudflare R2 or local fallback storage."""
        if self.is_configured:
            try:
                import boto3
                s3 = boto3.client(
                    "s3",
                    endpoint_url=self.endpoint_url,
                    aws_access_key_id=self.access_key,
                    aws_secret_access_key=self.secret_key,
                    region_name="auto"
                )
                response = s3.get_object(Bucket=self.bucket_name, Key=object_key)
                return response["Body"].read()
            except Exception as e:
                print(f"[CloudflareR2] Download failed, checking local disk: {e}")

        # Local storage fallback
        dest_path = os.path.join(self.local_storage_dir, object_key.replace("/", "_"))
        if os.path.exists(dest_path):
            with open(dest_path, "rb") as f:
                return f.read()
        return None

# Global singleton
r2_storage = CloudflareR2Storage()
