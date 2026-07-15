from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class JobCriteriaInfo(BaseModel):
    id: str
    title: str

    class Config:
        from_attributes = True


class EvaluationOut(BaseModel):
    id: str
    scores: dict
    overall_score: int
    decision: str
    reviewer_override: str | None
    reviewer_name: str | None = None
    evaluated_at: datetime
    criteria: JobCriteriaInfo

    class Config:
        from_attributes = True


class EvaluatedCriteriaInfo(BaseModel):
    title: str
    overall_score: int
    decision: str

    class Config:
        from_attributes = True


class CandidateListItem(BaseModel):
    id: str
    name: str | None
    email: str | None
    received_at: datetime
    overall_score: int | None = None
    decision: str | None = None
    reviewer: str | None = None
    evaluations: list[EvaluatedCriteriaInfo] = []

    class Config:
        from_attributes = True


class CandidateDetail(BaseModel):
    id: str
    name: str | None
    email: str | None
    raw_file_url: str
    extracted_data: dict | None
    received_at: datetime
    evaluations: list[EvaluationOut] = []

    class Config:
        from_attributes = True


class OverrideRequest(BaseModel):
    decision: str  # advance | review | rejected
    reviewer: str
    evaluation_id: str | None = None
