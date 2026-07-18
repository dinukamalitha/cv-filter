from __future__ import annotations

import email
from email.header import decode_header
import hashlib
import imaplib
import logging
import os

import redis as redis_lib
from apps.worker.celery_app import celery_app
from apps.api.db import SessionLocal
from apps.api.models.orm import CandidateORM, JobCriteriaORM
from sqlalchemy import select

logger = logging.getLogger(__name__)

SUPPORTED_EXTENSIONS = (".pdf", ".docx")

REDIS_URL = os.environ.get("REDIS_URL", "redis://redis:6379/0")


def _redis() -> redis_lib.Redis:
    return redis_lib.from_url(REDIS_URL, decode_responses=True)


def decode_mime_header(val: str | None) -> str:
    if not val:
        return ""
    try:
        decoded = decode_header(val)
    except Exception:
        return val
    parts = []
    for bytes_or_str, encoding in decoded:
        if isinstance(bytes_or_str, bytes):
            parts.append(bytes_or_str.decode(encoding or "utf-8", errors="replace"))
        else:
            parts.append(bytes_or_str)
    return "".join(parts)


@celery_app.task(name="apps.worker.tasks.fetch_emails.poll_inbox")
def poll_inbox() -> int:
    """Poll the configured IMAP inbox for unseen mail with CV attachments.

    Dispatches one process_cv task per attachment found. Returns the number
    of attachments dispatched (useful for tests/monitoring).
    """
    r = _redis()
    # Signal that scanning is in progress immediately
    r.set("cv_filter:poll_active", "1", ex=30)

    host = os.environ["IMAP_HOST"]
    user = os.environ["IMAP_USER"]
    password = os.environ["IMAP_PASSWORD"]
    mailbox = os.environ.get("IMAP_MAILBOX", "INBOX")

    dispatched = 0
    imap = imaplib.IMAP4_SSL(host)
    try:
        imap.login(user, password)
        imap.select(mailbox)

        # Get active criteria first to match subjects against them
        db = SessionLocal()
        try:
            active_criteria = db.execute(
                select(JobCriteriaORM).where(JobCriteriaORM.is_active.is_(True))
            ).scalars().all()
        finally:
            db.close()

        status, data = imap.search(None, "UNSEEN", "SUBJECT", '"Application for the position"')
        if status != "OK":
            logger.warning("IMAP search failed: %s", status)
            return 0

        for num in data[0].split():
            status, msg_data = imap.fetch(num, "(RFC822)")
            if status != "OK" or not msg_data or msg_data[0] is None:
                logger.warning("Failed to fetch message ID %s: status=%s", num, status)
                continue

            if not isinstance(msg_data[0], (tuple, list)) or len(msg_data[0]) < 2:
                logger.warning("Unexpected message data format for message ID %s", num)
                continue

            msg = email.message_from_bytes(msg_data[0][1])
            
            subject = decode_mime_header(msg.get("Subject", ""))
            subject_lower = subject.lower()
            prefix_lower = "application for the position "
            if not subject_lower.startswith(prefix_lower):
                imap.store(num, "-FLAGS", "\\Seen")
                continue

            job_title = subject[len(prefix_lower):].strip()
            if not job_title:
                imap.store(num, "-FLAGS", "\\Seen")
                continue

            # Check if there is a matching job criteria
            job_title_clean = job_title.lower().strip()
            has_matching = False
            for criteria in active_criteria:
                title_clean = criteria.title.lower().strip()
                if title_clean in job_title_clean or job_title_clean in title_clean:
                    has_matching = True
                    break

            if not has_matching:
                logger.info(
                    "No matching active job criteria for job title '%s'. Leaving email unread.",
                    job_title,
                )
                imap.store(num, "-FLAGS", "\\Seen")
                continue

            sender = msg.get("From", "")

            for part in msg.walk():
                if part.get_content_disposition() != "attachment":
                    continue
                filename = part.get_filename()
                if not filename or not filename.lower().endswith(SUPPORTED_EXTENSIONS):
                    continue

                payload = part.get_payload(decode=True)
                if not isinstance(payload, bytes):
                    continue

                content_hash = hashlib.sha256(payload).hexdigest()
                source_email_id = f"{sender}:{content_hash}"

                # Check if this CV attachment was already processed against
                # ALL currently-active criteria. If new criteria were added
                # after the initial evaluation, we must re-dispatch so the
                # candidate gets scored against them too.
                db_check = SessionLocal()
                try:
                    existing_candidate = db_check.execute(
                        select(CandidateORM).where(CandidateORM.source_email_id == source_email_id)
                    ).scalar_one_or_none()

                    if existing_candidate:
                        # Find criteria that have no evaluation for this candidate yet
                        from apps.api.models.orm import EvaluationORM
                        evaluated_criteria_ids = {
                            e.job_criteria_id
                            for e in db_check.execute(
                                select(EvaluationORM).where(
                                    EvaluationORM.candidate_id == existing_candidate.id
                                )
                            ).scalars().all()
                        }
                        unevaluated = [
                            c for c in active_criteria
                            if c.id not in evaluated_criteria_ids
                        ]
                        if not unevaluated:
                            logger.info(
                                "CV already fully evaluated for all active criteria "
                                "(source_email_id=%s). Skipping.",
                                source_email_id,
                            )
                            continue  # will be marked Seen at end of message loop
                        else:
                            logger.info(
                                "CV exists but has %d unevaluated criteria set(s); re-dispatching.",
                                len(unevaluated),
                            )
                            # Fall through to dispatch process_cv below
                finally:
                    db_check.close()
                from apps.worker.tasks.process_cv import process_cv
                process_cv.apply_async(
                    kwargs={
                        "file_bytes_hex": payload.hex(),
                        "filename": filename,
                        "sender": sender,
                        "source_email_id": source_email_id,
                        "job_title": job_title,
                    },
                    countdown=dispatched * 20,  # stagger execution by 20 seconds to avoid rate limits
                )
                # Track this CV as pending in Redis
                r.incr("cv_filter:cv_processing_count")
                r.expire("cv_filter:cv_processing_count", 300)  # 5 min safety TTL
                dispatched += 1

            imap.store(num, "+FLAGS", "\\Seen")
    finally:
        try:
            imap.logout()
        except Exception:
            pass
        # poll_inbox itself is done — clear its active flag
        r.delete("cv_filter:poll_active")

    logger.info("Dispatched %d CV(s) for processing", dispatched)
    return dispatched
