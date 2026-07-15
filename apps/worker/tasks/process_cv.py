from __future__ import annotations

import logging
import openai
from sqlalchemy import select

from apps.api.db import SessionLocal
from apps.api.models.orm import CandidateORM, EvaluationORM, JobCriteriaORM
from apps.worker.celery_app import celery_app
from apps.worker.storage import upload_cv_file
from packages.agent_core.criteria import JobCriteria
from packages.agent_core.parsing import extract_text, truncate_for_llm
from packages.agent_core.extractor import extract_candidate
from packages.agent_core.evaluator import evaluate_candidate
from packages.agent_core.decision import decide

logger = logging.getLogger(__name__)


def find_matching_criteria(
    objective_title: str | None, active_criteria: list[JobCriteriaORM], fallback_to_all: bool = True
) -> list[JobCriteriaORM]:
    if not objective_title:
        return active_criteria if fallback_to_all else []

    objective_clean = objective_title.lower().strip()

    # Direct substring matches (e.g. 'backend engineer' in 'senior backend engineer')
    matches = []
    for criteria in active_criteria:
        title_clean = criteria.title.lower().strip()
        if title_clean in objective_clean or objective_clean in title_clean:
            matches.append(criteria)

    if matches:
        return matches

    # Keyword-based matching for common software engineering roles if substring match fails
    keywords = ["backend", "frontend", "fullstack", "devops", "qa", "data scientist", "mobile", "ios", "android"]
    for criteria in active_criteria:
        title_clean = criteria.title.lower().strip()
        for kw in keywords:
            if kw in objective_clean and kw in title_clean:
                matches.append(criteria)
                break

    if matches:
        return matches

    return active_criteria if fallback_to_all else []


@celery_app.task(
    name="apps.worker.tasks.process_cv.process_cv",
    autoretry_for=(openai.OpenAIError,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 30},
)
def process_cv(
    file_bytes_hex: str,
    filename: str,
    sender: str,
    source_email_id: str,
    job_title: str | None = None,
) -> str | None:
    """Run the full extract -> evaluate -> decide pipeline for one CV and
    persist the candidate + evaluations. Runs once per matching or all active
    job criteria sets.
    """
    file_bytes = bytes.fromhex(file_bytes_hex)
    db = SessionLocal()
    try:
        existing = db.execute(
            select(CandidateORM).where(CandidateORM.source_email_id == source_email_id)
        ).scalar_one_or_none()
        if existing:
            logger.info("Duplicate CV (already processed): %s", source_email_id)
            return existing.id

        raw_file_url = upload_cv_file(file_bytes, filename)

        active_criteria = list(
            db.execute(
                select(JobCriteriaORM).where(JobCriteriaORM.is_active.is_(True))
            ).scalars().all()
        )

        if not active_criteria:
            logger.warning(
                "No active job criteria configured; storing candidate without evaluation"
            )
            candidate = CandidateORM(
                email=sender,
                source_email_id=source_email_id,
                raw_file_url=raw_file_url,
            )
            db.add(candidate)
            db.commit()
            db.refresh(candidate)
            return candidate.id

        # Extract CV text and candidate profile ONCE
        raw_text = extract_text(file_bytes, filename)
        truncated = truncate_for_llm(raw_text)
        profile = extract_candidate(truncated)

        # Match job title against criteria
        if job_title:
            matching_criteria = find_matching_criteria(
                job_title, active_criteria, fallback_to_all=False
            )
        else:
            matching_criteria = find_matching_criteria(
                profile.objective_job_title, active_criteria, fallback_to_all=True
            )

        candidate = CandidateORM(
            email=profile.email or sender,
            name=profile.name or None,
            source_email_id=source_email_id,
            raw_file_url=raw_file_url,
            extracted_data=profile.model_dump(),
        )
        db.add(candidate)
        db.flush()  # get candidate.id without committing yet

        for criteria_row in matching_criteria:
            criteria = JobCriteria(**criteria_row.config)
            
            # Score and decide using the pre-extracted profile
            evaluation_result = evaluate_candidate(profile, criteria)
            decision_outcome = decide(evaluation_result, criteria)

            evaluation = EvaluationORM(
                candidate_id=candidate.id,
                job_criteria_id=criteria_row.id,
                scores=evaluation_result.model_dump(),
                overall_score=evaluation_result.overall_score,
                decision=decision_outcome,
            )
            db.add(evaluation)

        db.commit()
        db.refresh(candidate)
        logger.info(
            "Processed candidate %s against %d criteria set(s)",
            candidate.id,
            len(matching_criteria),
        )
        return candidate.id
    finally:
        db.close()
