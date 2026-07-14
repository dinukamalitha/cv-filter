"""Job criteria configuration.

Criteria are treated as structured, versioned data (not baked into prompts)
so recruiters can create/edit them without a code deploy, and so every
evaluation can be traced back to the exact criteria version used.
"""
from __future__ import annotations

from pydantic import BaseModel, Field


class JobCriteria(BaseModel):
    id: str | None = None
    title: str
    required_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    min_years_experience: int = 0
    required_education_level: str | None = None

    # Hard requirements are plain-language statements checked by the
    # evaluator agent (e.g. "must be authorized to work in the EU").
    # Any unmet hard requirement forces an automatic rejection in the
    # deterministic decision layer, regardless of overall score.
    hard_requirements: list[str] = Field(default_factory=list)

    # Scoring weights must sum to 1.0 (validated below).
    weight_skills: float = 0.40
    weight_experience: float = 0.30
    weight_education: float = 0.15
    weight_other: float = 0.15

    # Decision thresholds on the 0-100 overall score.
    advance_threshold: int = 80
    review_threshold: int = 30

    def weights_sum_ok(self, tolerance: float = 0.01) -> bool:
        total = (
            self.weight_skills
            + self.weight_experience
            + self.weight_education
            + self.weight_other
        )
        return abs(total - 1.0) <= tolerance
