from __future__ import annotations

import os

from celery import Celery
from celery.schedules import timedelta

REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
POLL_SECONDS = int(os.environ.get("IMAP_POLL_SECONDS", "120"))

celery_app = Celery("cv_filter", broker=REDIS_URL, backend=REDIS_URL)
celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
)

celery_app.conf.beat_schedule = {
    "poll-email-inbox": {
        "task": "apps.worker.tasks.fetch_emails.poll_inbox",
        "schedule": timedelta(seconds=POLL_SECONDS),
    },
}

# Ensure tasks are registered
from apps.worker.tasks import fetch_emails, process_cv  # noqa: E402,F401
