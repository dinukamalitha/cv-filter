from __future__ import annotations

import email
from email.header import decode_header
import hashlib
import imaplib
import logging
import os

from apps.worker.celery_app import celery_app

logger = logging.getLogger(__name__)

SUPPORTED_EXTENSIONS = (".pdf", ".docx")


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
    host = os.environ["IMAP_HOST"]
    user = os.environ["IMAP_USER"]
    password = os.environ["IMAP_PASSWORD"]
    mailbox = os.environ.get("IMAP_MAILBOX", "INBOX")

    dispatched = 0
    imap = imaplib.IMAP4_SSL(host)
    try:
        imap.login(user, password)
        imap.select(mailbox)
        status, data = imap.search(None, "UNSEEN", "SUBJECT", '"CV Review -"')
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
            if not subject.startswith("CV Review -"):
                imap.store(num, "+FLAGS", "\\Seen")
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

                from apps.worker.tasks.process_cv import process_cv

                process_cv.apply_async(
                    kwargs={
                        "file_bytes_hex": payload.hex(),
                        "filename": filename,
                        "sender": sender,
                        "source_email_id": source_email_id,
                    },
                    countdown=dispatched * 20,  # stagger execution by 20 seconds to avoid rate limits
                )
                dispatched += 1

            imap.store(num, "+FLAGS", "\\Seen")
    finally:
        try:
            imap.logout()
        except Exception:
            pass

    logger.info("Dispatched %d CV(s) for processing", dispatched)
    return dispatched
