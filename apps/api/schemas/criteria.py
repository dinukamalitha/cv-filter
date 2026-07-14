from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel

from packages.agent_core.criteria import JobCriteria


class CriteriaCreate(BaseModel):
    config: JobCriteria


class CriteriaOut(BaseModel):
    id: str
    title: str
    config: dict
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
