from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from apps.api.db import get_db
from apps.api.models.orm import CandidateORM, EvaluationORM
from apps.api.schemas.candidate import CandidateDetail, CandidateListItem, OverrideRequest, EvaluatedCriteriaInfo

router = APIRouter(prefix="/candidates", tags=["candidates"])


@router.get("/", response_model=list[CandidateListItem])
def list_candidates(
    decision: str | None = None,
    min_score: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    """List candidates joined with their latest evaluation, most recent first."""
    stmt = (
        select(CandidateORM)
        .options(joinedload(CandidateORM.evaluations).joinedload(EvaluationORM.criteria))
        .order_by(CandidateORM.received_at.desc())
        .limit(limit)
    )
    candidates = db.execute(stmt).unique().scalars().all()

    results: list[CandidateListItem] = []
    for c in candidates:
        latest = max(c.evaluations, key=lambda e: e.evaluated_at, default=None)
        score = latest.overall_score if latest else None
        dec = (latest.reviewer_override or latest.decision) if latest else None

        if decision and dec != decision:
            continue
        if score is not None and score < min_score:
            continue

        results.append(
            CandidateListItem(
                id=c.id,
                name=c.name,
                email=c.email,
                received_at=c.received_at,
                overall_score=score,
                decision=dec,
                evaluations=[
                    EvaluatedCriteriaInfo(
                        title=e.criteria.title if e.criteria else "Unknown",
                        overall_score=e.overall_score,
                        decision=e.reviewer_override or e.decision,
                    )
                    for e in c.evaluations
                ]
            )
        )
    return results


@router.get("/{candidate_id}", response_model=CandidateDetail)
def get_candidate(candidate_id: str, db: Session = Depends(get_db)):
    stmt = (
        select(CandidateORM)
        .options(joinedload(CandidateORM.evaluations).joinedload(EvaluationORM.criteria))
        .where(CandidateORM.id == candidate_id)
    )
    candidate = db.execute(stmt).unique().scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate


@router.post("/{candidate_id}/override")
def override_decision(candidate_id: str, body: OverrideRequest, db: Session = Depends(get_db)):
    if body.decision not in {"advance", "review", "rejected"}:
        raise HTTPException(status_code=400, detail="Invalid decision value")

    candidate = db.get(CandidateORM, candidate_id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    if body.evaluation_id:
        evaluation = db.get(EvaluationORM, body.evaluation_id)
        if not evaluation or evaluation.candidate_id != candidate_id:
            raise HTTPException(status_code=404, detail="Evaluation not found")
    else:
        evaluation = max(candidate.evaluations, key=lambda e: e.evaluated_at, default=None)

    if not evaluation:
        raise HTTPException(status_code=400, detail="Candidate has no evaluation to override")

    evaluation.reviewer_override = body.decision
    db.add(evaluation)
    db.commit()
    return {"status": "ok", "candidate_id": candidate_id, "decision": body.decision}


@router.get("/{candidate_id}/file")
def get_candidate_file_url(candidate_id: str, db: Session = Depends(get_db)):
    candidate = db.get(CandidateORM, candidate_id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    # Starter returns the stored URL directly. In production, generate a
    # short-lived signed URL here instead of exposing a permanent one.
    return {"url": candidate.raw_file_url}
