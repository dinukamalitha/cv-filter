"""Raw text extraction from CV files (PDF / DOCX).

Kept separate from the LLM extraction step so it can be unit tested with
fixture files and swapped out (e.g. for OCR fallback on scanned PDFs)
without touching anything downstream.
"""
from __future__ import annotations

import io
from pathlib import Path

import docx
import pdfplumber

SUPPORTED_EXTENSIONS = {".pdf", ".docx"}


class UnsupportedFileType(ValueError):
    pass


def extract_text(file_bytes: bytes, filename: str) -> str:
    """Extract raw text from a CV file given its bytes and original filename."""
    suffix = Path(filename).suffix.lower()

    if suffix == ".pdf":
        return _extract_pdf_text(file_bytes)
    if suffix == ".docx":
        return _extract_docx_text(file_bytes)

    raise UnsupportedFileType(
        f"Unsupported file type '{suffix}'. Supported: {sorted(SUPPORTED_EXTENSIONS)}"
    )


def _extract_pdf_text(file_bytes: bytes) -> str:
    text_parts: list[str] = []
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            text_parts.append(page.extract_text() or "")
    return "\n".join(text_parts).strip()


def _extract_docx_text(file_bytes: bytes) -> str:
    document = docx.Document(io.BytesIO(file_bytes))
    return "\n".join(p.text for p in document.paragraphs).strip()


# Cap how much raw text we ever send to the LLM, to bound cost/latency on
# unusually long documents. Simple truncation is fine for a starter; a real
# system might summarize the tail instead of dropping it.
MAX_CHARS_FOR_LLM = 20_000


def truncate_for_llm(text: str, max_chars: int = MAX_CHARS_FOR_LLM) -> str:
    if len(text) <= max_chars:
        return text
    return text[:max_chars] + "\n\n[...truncated...]"
