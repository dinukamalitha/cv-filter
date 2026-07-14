"""Deterministic decision layer.

Deliberately NOT an LLM call. The evaluator's llm_recommendation is
advisory input, but the actual advance/review/reject outcome is decided by
plain rules your team controls and can reason about/audit -- this is what
keeps the pipeline explainable and consistent across runs.
"""
from __future__ import annotations

from typing import Literal

from .criteria import JobCriteria
from .evaluator import EvaluationResult

Decision = Literal["advance", "review", "rejected"]


def decide(evaluation: EvaluationResult, criteria: JobCriteria) -> Decision:
    if evaluation.unmet_hard_requirements:
        return "rejected"

    if evaluation.overall_score >= criteria.advance_threshold:
        return "advance"

    if evaluation.overall_score >= criteria.review_threshold:
        return "review"

    return "rejected"
