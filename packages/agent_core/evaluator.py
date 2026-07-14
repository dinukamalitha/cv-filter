"""Evaluator agent: scores a CandidateProfile against JobCriteria.

Like the extractor, this step only produces a *recommendation* with
per-dimension scores and justification -- it does not make the final
advance/reject call. See decision.py for the deterministic layer that
turns this into an actual outcome.
"""
from __future__ import annotations

import json
import logging

from pydantic import BaseModel, Field, ValidationError

from .criteria import JobCriteria
from .extractor import CandidateProfile
from .llm_client import DEFAULT_MODEL, chat_json

logger = logging.getLogger(__name__)


class EvaluationResult(BaseModel):
    skills_score: int = 0
    experience_score: int = 0
    education_score: int = 0
    other_score: int = 0
    overall_score: int = 0
    justification: str = ""
    unmet_hard_requirements: list[str] = Field(default_factory=list)
    llm_recommendation: str = "review"  # advance | reject | review -- advisory only


EVALUATION_SYSTEM_PROMPT = """\
You evaluate a candidate's profile against a job's hiring criteria and
return objective, evidence-based scores as JSON. Base every score strictly
on the candidate_profile and criteria JSON provided -- do not use outside
knowledge about the named companies, schools, or the candidate.

Score each dimension 0-100:
- skills_score: coverage of required_skills and preferred_skills
- experience_score: years_experience vs min_years_experience and relevance
  of work_history
- education_score: fit against required_education_level (if any)
- other_score: certifications, location fit, general strength of profile

overall_score = weighted average using the criteria's weight_* fields
(weight_skills, weight_experience, weight_education, weight_other).

Separately, check each string in hard_requirements against the candidate
profile and list any that are clearly unmet in unmet_hard_requirements
(only include ones you can justify from the given data; leave empty if
requirements are met or cannot be assessed from the CV alone).

Return a single JSON object:
{
  "skills_score": int, "experience_score": int, "education_score": int,
  "other_score": int, "overall_score": int,
  "justification": string,  // 2-4 sentences citing specific evidence
  "unmet_hard_requirements": [string, ...],
  "llm_recommendation": "advance" | "reject" | "review"
}
"""


def evaluate_candidate(
    profile: CandidateProfile,
    criteria: JobCriteria,
    *,
    model: str = DEFAULT_MODEL,
) -> EvaluationResult:
    payload = {
        "candidate_profile": profile.model_dump(),
        "criteria": criteria.model_dump(),
    }
    user_message = json.dumps(payload)

    for attempt in range(2):
        raw_output = chat_json(EVALUATION_SYSTEM_PROMPT, user_message, model=model)
        try:
            data = json.loads(raw_output)
            return EvaluationResult(**data)
        except (json.JSONDecodeError, ValidationError) as exc:
            logger.warning("Evaluation parse failed (attempt %s): %s", attempt, exc)
            user_message = (
                f"{json.dumps(payload)}\n\nYour previous response failed to "
                f"validate: {exc}. Return corrected JSON."
            )

    logger.error("Evaluation failed after retries; defaulting to manual review")
    return EvaluationResult(
        justification="Automated evaluation failed; needs manual review.",
        llm_recommendation="review",
    )
