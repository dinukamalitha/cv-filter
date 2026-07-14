"""The full agent pipeline: raw file bytes -> stored, decided candidate.

This is the single entry point worker tasks and tests should call. Each
stage below (parse -> extract -> evaluate -> decide) is independently
testable via the other modules in this package; this module just wires
them together and returns a plain dict ready to persist.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field

from .criteria import JobCriteria
from .decision import Decision, decide
from .evaluator import EvaluationResult, evaluate_candidate
from .extractor import CandidateProfile, extract_candidate
from .parsing import extract_text, truncate_for_llm

logger = logging.getLogger(__name__)


@dataclass
class PipelineResult:
    profile: CandidateProfile
    evaluation: EvaluationResult
    decision: Decision
    raw_text_char_count: int = 0
    errors: list[str] = field(default_factory=list)


def run_pipeline(
    file_bytes: bytes,
    filename: str,
    criteria: JobCriteria,
) -> PipelineResult:
    raw_text = extract_text(file_bytes, filename)
    truncated = truncate_for_llm(raw_text)

    profile = extract_candidate(truncated)
    evaluation = evaluate_candidate(profile, criteria)
    outcome = decide(evaluation, criteria)

    errors = []
    if profile.needs_manual_review:
        errors.append("extraction_incomplete")

    return PipelineResult(
        profile=profile,
        evaluation=evaluation,
        decision=outcome,
        raw_text_char_count=len(raw_text),
        errors=errors,
    )
