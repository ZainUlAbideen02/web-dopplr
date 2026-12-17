from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class AnalysisCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    notes: str = Field(default="", max_length=5000)
    prediction_id: Optional[str] = None


class AnalysisUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=120)
    notes: Optional[str] = Field(default=None, max_length=5000)
    prediction_id: Optional[str] = None


class AnalysisResponse(BaseModel):
    id: str
    title: str
    notes: str
    owner_id: str
    prediction_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
