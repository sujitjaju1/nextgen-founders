from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class ReviewCreate(BaseModel):
    doctor_id: int
    appointment_id: Optional[int] = None
    rating: int  # 1-5 stars
    comment: Optional[str] = None


class ReviewOut(BaseModel):
    id: int
    doctor_id: int
    user_id: int
    appointment_id: Optional[int]
    rating: int
    comment: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
