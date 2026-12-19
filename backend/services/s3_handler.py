import os
from pathlib import Path
from uuid import uuid4

import boto3
from botocore.config import Config
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

AWS_ACCESS_KEY_ID = os.getenv("AWS_ACCESS_KEY_ID", "").strip()
AWS_SECRET_ACCESS_KEY = os.getenv("AWS_SECRET_ACCESS_KEY", "").strip()
AWS_STORAGE_BUCKET_NAME = os.getenv("AWS_STORAGE_BUCKET_NAME", "").strip()
AWS_S3_REGION_NAME = os.getenv("AWS_S3_REGION_NAME", "").strip()

_missing_vars = [
    name
    for name, val in [
        ("AWS_ACCESS_KEY_ID", AWS_ACCESS_KEY_ID),
        ("AWS_SECRET_ACCESS_KEY", AWS_SECRET_ACCESS_KEY),
        ("AWS_STORAGE_BUCKET_NAME", AWS_STORAGE_BUCKET_NAME),
        ("AWS_S3_REGION_NAME", AWS_S3_REGION_NAME),
    ]
    if not val
]
if _missing_vars:
    raise RuntimeError(
        f"Missing required AWS S3 environment variables: {', '.join(_missing_vars)}"
    )

s3_client = boto3.client(
    "s3",
    aws_access_key_id=AWS_ACCESS_KEY_ID,
    aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
    region_name=AWS_S3_REGION_NAME,
    config=Config(signature_version="s3v4"),
)


def store_file(file, meeting_id: int) -> str:
    """Upload an audio file to private S3 storage and return its object key."""
    filename = getattr(file, "name", "") or ""
    ext = os.path.splitext(filename)[1].lstrip(".").lower() or "webm"
    key = f"meetings/{meeting_id}/audio/{uuid4()}.{ext}"
    content_type = getattr(file, "content_type", None) or "audio/webm"

    if hasattr(file, "seek"):
        file.seek(0)

    s3_client.upload_fileobj(
        file,
        AWS_STORAGE_BUCKET_NAME,
        key,
        ExtraArgs={"ContentType": content_type},
    )
    return key


def fetch_file(key: str, expires: int = 3600) -> str:
    """Generate a fresh presigned GET URL for a private S3 object key."""
    return s3_client.generate_presigned_url(
        "get_object",
        Params={"Bucket": AWS_STORAGE_BUCKET_NAME, "Key": key},
        ExpiresIn=expires,
    )


def get_file_bytes(key: str) -> tuple[bytes, str]:
    """Download raw audio bytes and content type from S3 for transcription."""
    resp = s3_client.get_object(Bucket=AWS_STORAGE_BUCKET_NAME, Key=key)
    data = resp["Body"].read()
    content_type = resp.get("ContentType") or "audio/webm"
    return data, content_type


def update_file(key: str, file) -> str:
    """Overwrite an existing S3 object at the same key."""
    content_type = getattr(file, "content_type", None) or "audio/webm"
    if hasattr(file, "seek"):
        file.seek(0)

    s3_client.upload_fileobj(
        file,
        AWS_STORAGE_BUCKET_NAME,
        key,
        ExtraArgs={"ContentType": content_type},
    )
    return key


def delete_file(key: str) -> None:
    """Delete an object from S3."""
    s3_client.delete_object(Bucket=AWS_STORAGE_BUCKET_NAME, Key=key)
