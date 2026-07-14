from __future__ import annotations

import os
import uuid

import boto3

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
    client.put_object(Bucket=bucket, Key=key, Body=file_bytes)
    return f"s3://{bucket}/{key}"
