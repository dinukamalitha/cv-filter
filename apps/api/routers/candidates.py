from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from apps.api.db import get_db
from apps.api.models.orm import CandidateORM, EvaluationORM
from apps.api.schemas.candidate import CandidateDetail, CandidateListItem, OverrideRequest, EvaluatedCriteriaInfo
import os
import boto3

_s3_client = None

def get_s3_client():
    global _s3_client
    if _s3_client is None:
        _s3_client = boto3.client(
            "s3",
            endpoint_url=os.environ.get("S3_ENDPOINT_URL"),
            aws_access_key_id=os.environ.get("S3_ACCESS_KEY"),
            aws_secret_access_key=os.environ.get("S3_SECRET_KEY"),
        )
    return _s3_client

router = APIRouter(prefix="/candidates", tags=["candidates"])

import redis as redis_lib

_redis_client = None

def get_redis() -> redis_lib.Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = redis_lib.from_url(
            os.environ.get("REDIS_URL", "redis://localhost:6379/0"),
            decode_responses=True,
        )
    return _redis_client

@router.get("/scanning")
def is_scanning():
    """Returns whether email-scanning or CV-processing is currently active.
    State is tracked directly in Redis by the worker tasks — much more
    reliable than querying the Celery inspector (which times out when workers
    are busy with LLM calls).
    """
    try:
        r = get_redis()
        poll_active = r.exists("cv_filter:poll_active") > 0
        cv_count = int(r.get("cv_filter:cv_processing_count") or 0)
        scanning = poll_active or cv_count > 0
    except Exception:
        scanning = False
    return {"scanning": scanning}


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
                reviewer=latest.reviewer_name if latest else None,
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

    if not body.reviewer or not body.reviewer.strip():
        raise HTTPException(status_code=400, detail="Reviewer name is required to override the decision")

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
    evaluation.reviewer_name = body.reviewer.strip()
    db.add(evaluation)
    db.commit()
    return {"status": "ok", "candidate_id": candidate_id, "decision": body.decision}


@router.get("/{candidate_id}/file")
def get_candidate_file(candidate_id: str, db: Session = Depends(get_db)):
    candidate = db.get(CandidateORM, candidate_id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    url = candidate.raw_file_url
    if not url.startswith("s3://"):
        raise HTTPException(status_code=400, detail="Invalid file URL format stored in DB")
        
    parts = url[5:].split("/", 1)
    bucket = parts[0]
    key = parts[1]
    
    s3 = get_s3_client()
    try:
        obj = s3.get_object(Bucket=bucket, Key=key)
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"File not found in storage: {str(e)}")
        
    # Infer Content-Type
    media_type = "application/octet-stream"
    if key.lower().endswith(".pdf"):
        media_type = "application/pdf"
    elif key.lower().endswith(".docx"):
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    elif key.lower().endswith(".doc"):
        media_type = "application/msword"
        
    # Get filename
    filename = key.split("/")[-1]
    
    return StreamingResponse(
        obj["Body"],
        media_type=media_type,
        headers={
            "Content-Disposition": f"inline; filename={filename}"
        }
    )
