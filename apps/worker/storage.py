from __future__ import annotations

import logging
import os
import uuid

import boto3
from botocore.exceptions import ClientError

logger = logging.getLogger(__name__)

_s3_client = None


def get_s3_client():
    global _s3_client
    if _s3_client is None:
        _s3_client = boto3.client(
            "s3",
            endpoint_url=os.environ.get("S3_ENDPOINT_URL"),
            aws_access_key_id=os.environ.get("S3_ACCESS_KEY"),
            aws_secret_access_key=os.environ.get("S3_SECRET_KEY"),
        )
    return _s3_client


def ensure_bucket_exists(client, bucket: str) -> None:
    """Create the S3/MinIO bucket if it does not already exist."""
    try:
        client.head_bucket(Bucket=bucket)
    except ClientError as e:
        error_code = e.response["Error"]["Code"]
        if error_code in ("404", "NoSuchBucket"):
            logger.info("Bucket '%s' not found — creating it now.", bucket)
            client.create_bucket(Bucket=bucket)
        else:
            raise


def upload_cv_file(file_bytes: bytes, original_filename: str) -> str:
    """Upload raw CV bytes to object storage, return a storage URL/key.

    Files are stored under a random UUID key (never the original filename)
    to avoid path traversal / collision issues and to keep filenames out of
    the storage layer entirely.
    """
    bucket = os.environ["S3_BUCKET"]
    ext = original_filename.rsplit(".", 1)[-1].lower()
    key = f"raw-cvs/{uuid.uuid4()}.{ext}"

    client = get_s3_client()
    ensure_bucket_exists(client, bucket)
    client.put_object(Bucket=bucket, Key=key, Body=file_bytes)
    return f"s3://{bucket}/{key}"
