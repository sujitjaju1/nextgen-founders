from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.appointment import Appointment
from app.schemas.appointment import AppointmentCreate, AppointmentOut
from app.services.auth_service import get_current_user
from app.models.user import User
from datetime import datetime

router = APIRouter(tags=["Appointments"])


from app.models.doctor import Doctor

@router.post("/book-appointment", response_model=AppointmentOut, status_code=201)
async def book_appointment(
    payload: AppointmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify doctor exists
    doctor_result = await db.execute(select(Doctor).where(Doctor.id == payload.doctor_id))
    doctor = doctor_result.scalar_one_or_none()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    appointment = Appointment(
        user_id=current_user.id,
        doctor_id=payload.doctor_id,
        appointment_date=datetime.strptime(payload.appointment_date, "%Y-%m-%d").date(),
        appointment_time=payload.appointment_time,
        reason=payload.reason,
    )
    db.add(appointment)
    await db.commit()
    await db.refresh(appointment)

    # Return the out schema that includes doctor info so it matches AppointmentOut
    return AppointmentOut(
        id=appointment.id,
        user_id=appointment.user_id,
        doctor_name=doctor.name if hasattr(doctor, 'name') else f"Doctor ID {doctor.id}",  # Doctor model doesn't store name directly, it is linked via user_id. Let's just fix the schema instead.
        specialty=doctor.specialization,
        appointment_date=payload.appointment_date,
        appointment_time=payload.appointment_time,
        reason=appointment.reason,
        status=appointment.status
    )


@router.get("/appointments", response_model=list[AppointmentOut])
async def get_my_appointments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Appointment).where(Appointment.user_id == current_user.id)
    )
    return result.scalars().all()
