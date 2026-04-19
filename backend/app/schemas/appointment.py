from pydantic import BaseModel
from typing import Optional


class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_date: str   # e.g. "2024-06-15"
    appointment_time: str   # e.g. "10:30"
    reason: Optional[str] = None


class AppointmentUpdate(BaseModel):
    status: str  # pending | confirmed | completed | cancelled | rejected
    notes_from_doctor: Optional[str] = None


class AppointmentOut(BaseModel):
    id: int
    user_id: int
    doctor_name: str
    specialty: str
    appointment_date: str
    appointment_time: str
    reason: Optional[str]
    status: str
    notes_from_doctor: Optional[str]

    class Config:
        from_attributes = True
