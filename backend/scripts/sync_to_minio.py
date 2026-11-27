#!/usr/bin/env python3
"""
Sync local storage fallback and lakehouse files to local MinIO object storage.
"""

import os
import mimetypes
import boto3
from botocore.client import Config

MINIO_ENDPOINT = "http://localhost:9000"
MINIO_ACCESS_KEY = "chanakya_admin"
MINIO_SECRET_KEY = "chanakya_minio_secret"

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
FALLBACK_DIR = os.path.join(DATA_DIR, "storage_r2_fallback")
LAKEHOUSE_DIR = os.path.join(DATA_DIR, "lakehouse")

def get_s3():
    return boto3.client(
        "s3",
        endpoint_url=MINIO_ENDPOINT,
        aws_access_key_id=MINIO_ACCESS_KEY,
        aws_secret_access_key=MINIO_SECRET_KEY,
        config=Config(signature_version="s3v4"),
        region_name="us-east-1"
    )

def ensure_bucket(s3, bucket_name: str):
    existing = [b["Name"] for b in s3.list_buckets().get("Buckets", [])]
    if bucket_name not in existing:
        print(f"Creating bucket: {bucket_name}")
        s3.create_bucket(Bucket=bucket_name)
    else:
        print(f"Bucket {bucket_name} already exists.")

def sync_fallback(s3, bucket_name="chanakya-research-papers"):
    if not os.path.exists(FALLBACK_DIR):
        print(f"No fallback directory at {FALLBACK_DIR}")
        return

    files = [f for f in os.listdir(FALLBACK_DIR) if not f.startswith(".")]
    print(f"Syncing {len(files)} files to {bucket_name}...")

    for fname in sorted(files):
        fpath = os.path.join(FALLBACK_DIR, fname)
        if not os.path.isfile(fpath):
            continue

        # Map flat name back to folder hierarchy if applicable
        if fname.startswith("photos_"):
            key = "photos/" + fname[len("photos_"):]
        elif fname.startswith("thumbnails_"):
            key = "thumbnails/" + fname[len("thumbnails_"):]
        elif fname.startswith("papers_"):
            key = "papers/" + fname[len("papers_"):]
        elif fname.startswith("official_"):
            key = "official/" + fname[len("official_"):]
        else:
            key = "uploads/" + fname

        content_type, _ = mimetypes.guess_type(fname)
        if not content_type:
            content_type = "application/octet-stream"

        with open(fpath, "rb") as f:
            s3.put_object(
                Bucket=bucket_name,
                Key=key,
                Body=f.read(),
                ContentType=content_type
            )
        print(f"  -> Uploaded: {key}")

def sync_lakehouse(s3, bucket_name="chanakya-lakehouse"):
    if not os.path.exists(LAKEHOUSE_DIR):
        print(f"No lakehouse directory at {LAKEHOUSE_DIR}")
        return

    print(f"Syncing lakehouse parquets to {bucket_name}...")
    for root, dirs, files in os.walk(LAKEHOUSE_DIR):
        for fname in files:
            if fname.startswith("."):
                continue
            fpath = os.path.join(root, fname)
            rel_path = os.path.relpath(fpath, LAKEHOUSE_DIR)
            key = f"lakehouse/{rel_path}".replace("\\", "/")
            
            with open(fpath, "rb") as f:
                s3.put_object(
                    Bucket=bucket_name,
                    Key=key,
                    Body=f.read(),
                    ContentType="application/octet-stream"
                )
            print(f"  -> Lakehouse uploaded: {key}")

    # Also back up operational store and warehouse duckdb
    for db_file, key in [("operational_store.json", "backups/operational_store.json"), ("warehouse.duckdb", "backups/warehouse.duckdb")]:
        db_path = os.path.join(DATA_DIR, db_file)
        if os.path.exists(db_path):
            with open(db_path, "rb") as f:
                s3.put_object(
                    Bucket=bucket_name,
                    Key=key,
                    Body=f.read(),
                    ContentType="application/octet-stream"
                )
            print(f"  -> Backup uploaded: {key}")

def main():
    s3 = get_s3()
    ensure_bucket(s3, "chanakya-research-papers")
    ensure_bucket(s3, "chanakya-lakehouse")
    ensure_bucket(s3, "chanakya-media")

    sync_fallback(s3, "chanakya-research-papers")
    sync_lakehouse(s3, "chanakya-lakehouse")
    print("\nMinIO sync complete! Buckets and objects populated.")

if __name__ == "__main__":
    main()
