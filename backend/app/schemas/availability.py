from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime


class AvailabilityCreate(BaseModel):
    date: str  # YYYY-MM-DD
    start_time: str  # HH:MM (24-hour format)
    end_time: str
    slot_duration_minutes: int = 30  # 15, 30, 45, or 60 mins
    max_patients: int = 1


class AvailabilityOut(BaseModel):
    id: int
    doctor_id: int
    date: date
    start_time: str
    end_time: str
    slot_duration_minutes: int
    max_patients: int
    is_available: bool
    created_at: datetime

    class Config:
        from_attributes = True
