from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from apps.api.db import get_db
from apps.api.models.orm import JobCriteriaORM
from apps.api.schemas.criteria import CriteriaCreate, CriteriaOut

router = APIRouter(prefix="/criteria", tags=["criteria"])


@router.get("/", response_model=list[CriteriaOut])
def list_criteria(active_only: bool = True, db: Session = Depends(get_db)):
    stmt = select(JobCriteriaORM)
    if active_only:
        stmt = stmt.where(JobCriteriaORM.is_active.is_(True))
    return db.execute(stmt.order_by(JobCriteriaORM.created_at.desc())).scalars().all()


@router.post("/", response_model=CriteriaOut)
def create_criteria(body: CriteriaCreate, db: Session = Depends(get_db)):
    if not body.config.weights_sum_ok():
        raise HTTPException(status_code=400, detail="Scoring weights must sum to 1.0")

    row = JobCriteriaORM(title=body.config.title, config=body.config.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.put("/{criteria_id}", response_model=CriteriaOut)
def update_criteria(criteria_id: str, body: CriteriaCreate, db: Session = Depends(get_db)):
    if not body.config.weights_sum_ok():
        raise HTTPException(status_code=400, detail="Scoring weights must sum to 1.0")

    row = db.get(JobCriteriaORM, criteria_id)
    if not row:
        raise HTTPException(status_code=404, detail="Criteria not found")

    row.title = body.config.title
    row.config = body.config.model_dump()
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/{criteria_id}")
def deactivate_criteria(criteria_id: str, db: Session = Depends(get_db)):
    row = db.get(JobCriteriaORM, criteria_id)
    if not row:
        raise HTTPException(status_code=404, detail="Criteria not found")
    row.is_active = False
    db.add(row)
    db.commit()
    return {"status": "ok"}

