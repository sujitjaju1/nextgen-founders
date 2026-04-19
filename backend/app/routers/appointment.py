from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.appointment import Appointment
from app.models.doctor import Doctor
from app.models.user import User
from app.schemas.appointment import AppointmentCreate, AppointmentOut, AppointmentUpdate
from app.services.auth_service import get_current_user
from datetime import datetime

router = APIRouter(tags=["Appointments"])


@router.post("/book-appointment", response_model=AppointmentOut, status_code=201)
async def book_appointment(
    payload: AppointmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Book an appointment with a doctor"""
    # Verify doctor exists
    doctor_result = await db.execute(select(Doctor).where(Doctor.id == payload.doctor_id))
    doctor = doctor_result.scalar_one_or_none()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    # Get doctor's user info
    user_result = await db.execute(select(User).where(User.id == doctor.user_id))
    doctor_user = user_result.scalar_one()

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

    return AppointmentOut(
        id=appointment.id,
        user_id=appointment.user_id,
        doctor_name=doctor_user.name,
        specialty=doctor.specialization,
        appointment_date=payload.appointment_date,
        appointment_time=payload.appointment_time,
        reason=appointment.reason,
        status=appointment.status,
        notes_from_doctor=appointment.notes_from_doctor,
    )


@router.get("/doctor/appointments", response_model=list[AppointmentOut])
async def get_doctor_appointments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all appointments belonging to the currently logged in doctor"""
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can view doctor appointments")

    # find doctor profile for the logged in doctor
    doc_result = await db.execute(select(Doctor).where(Doctor.user_id == current_user.id))
    doctor = doc_result.scalar_one_or_none()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    result = await db.execute(select(Appointment).where(Appointment.doctor_id == doctor.id))
    appointments = result.scalars().all()

    appointment_list = []
    for appointment in appointments:
        user_result = await db.execute(select(User).where(User.id == appointment.user_id))
        user = user_result.scalar_one()

        appointment_list.append(
            AppointmentOut(
                id=appointment.id,
                user_id=appointment.user_id,
                doctor_name=user.name,
                specialty=doctor.specialization,
                appointment_date=appointment.appointment_date.isoformat(),
                appointment_time=appointment.appointment_time,
                reason=appointment.reason,
                status=appointment.status,
                notes_from_doctor=appointment.notes_from_doctor,
            )
        )

    return appointment_list


@router.put("/appointments/{appointment_id}/decision", response_model=AppointmentOut)
async def decide_appointment(
    appointment_id: int,
    payload: AppointmentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Allow doctors to accept or reject a booking request"""
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can decide on appointments")

    result = await db.execute(select(Appointment).where(Appointment.id == appointment_id))
    appointment = result.scalar_one_or_none()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    doc_result = await db.execute(select(Doctor).where(Doctor.user_id == current_user.id))
    doctor = doc_result.scalar_one_or_none()
    if not doctor or appointment.doctor_id != doctor.id:
        raise HTTPException(status_code=403, detail="You can only decide on your own appointments")

    if payload.status not in {"confirmed", "rejected", "cancelled", "completed"}:
        raise HTTPException(status_code=400, detail="Invalid appointment status")

    appointment.status = payload.status
    appointment.notes_from_doctor = payload.notes_from_doctor
    await db.commit()
    await db.refresh(appointment)

    user_result = await db.execute(select(User).where(User.id == appointment.user_id))
    user = user_result.scalar_one()

    return AppointmentOut(
        id=appointment.id,
        user_id=appointment.user_id,
        doctor_name=user.name,
        specialty=doctor.specialization,
        appointment_date=appointment.appointment_date.isoformat(),
        appointment_time=appointment.appointment_time,
        reason=appointment.reason,
        status=appointment.status,
        notes_from_doctor=appointment.notes_from_doctor,
    )


@router.get("/appointments", response_model=list[AppointmentOut])
async def get_my_appointments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all appointments for current user"""
    result = await db.execute(
        select(Appointment).where(Appointment.user_id == current_user.id)
    )
    appointments = result.scalars().all()

    appointment_list = []
    for appointment in appointments:
        # Get doctor info
        doc_result = await db.execute(
            select(Doctor).where(Doctor.id == appointment.doctor_id)
        )
        doctor = doc_result.scalar_one()

        # Get doctor's user info
        user_result = await db.execute(select(User).where(User.id == doctor.user_id))
        doctor_user = user_result.scalar_one()

        appointment_list.append(
            AppointmentOut(
                id=appointment.id,
                user_id=appointment.user_id,
                doctor_name=doctor_user.name,
                specialty=doctor.specialization,
                appointment_date=appointment.appointment_date.isoformat(),
                appointment_time=appointment.appointment_time,
                reason=appointment.reason,
                status=appointment.status,
                notes_from_doctor=appointment.notes_from_doctor,
            )
        )

    return appointment_list


@router.get("/appointments/{appointment_id}", response_model=AppointmentOut)
async def get_appointment(
    appointment_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get specific appointment details"""
    result = await db.execute(
        select(Appointment).where(Appointment.id == appointment_id)
    )
    appointment = result.scalar_one_or_none()

    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if appointment.user_id != current_user.id and current_user.role != "admin":
        if current_user.role == "doctor":
            doc_result = await db.execute(select(Doctor).where(Doctor.user_id == current_user.id))
            doctor = doc_result.scalar_one_or_none()
            if not doctor or appointment.doctor_id != doctor.id:
                raise HTTPException(status_code=403, detail="You can only view your own appointments")
        else:
            raise HTTPException(status_code=403, detail="You can only view your own appointments")

    # Get doctor info
    doc_result = await db.execute(
        select(Doctor).where(Doctor.id == appointment.doctor_id)
    )
    doctor = doc_result.scalar_one()

    # Get doctor's user info
    user_result = await db.execute(select(User).where(User.id == doctor.user_id))
    doctor_user = user_result.scalar_one()

    return AppointmentOut(
        id=appointment.id,
        user_id=appointment.user_id,
        doctor_name=doctor_user.name,
        specialty=doctor.specialization,
        appointment_date=appointment.appointment_date.isoformat(),
        appointment_time=appointment.appointment_time,
        reason=appointment.reason,
        status=appointment.status,
        notes_from_doctor=appointment.notes_from_doctor,
    )


@router.put("/appointments/{appointment_id}", response_model=AppointmentOut)
async def update_appointment(
    appointment_id: int,
    payload: AppointmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update appointment details"""
    result = await db.execute(
        select(Appointment).where(Appointment.id == appointment_id)
    )
    appointment = result.scalar_one_or_none()

    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if appointment.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only update your own appointments")

    # Update fields
    appointment.appointment_date = datetime.strptime(
        payload.appointment_date, "%Y-%m-%d"
    ).date()
    appointment.appointment_time = payload.appointment_time
    appointment.reason = payload.reason

    await db.commit()
    await db.refresh(appointment)

    # Get doctor info
    doc_result = await db.execute(
        select(Doctor).where(Doctor.id == appointment.doctor_id)
    )
    doctor = doc_result.scalar_one()

    # Get doctor's user info
    user_result = await db.execute(select(User).where(User.id == doctor.user_id))
    doctor_user = user_result.scalar_one()

    return AppointmentOut(
        id=appointment.id,
        user_id=appointment.user_id,
        doctor_name=doctor_user.name,
        specialty=doctor.specialization,
        appointment_date=appointment.appointment_date.isoformat(),
        appointment_time=appointment.appointment_time,
        reason=appointment.reason,
        status=appointment.status,
        notes_from_doctor=appointment.notes_from_doctor,
    )


@router.delete("/appointments/{appointment_id}", status_code=204)
async def cancel_appointment(
    appointment_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cancel an appointment"""
    result = await db.execute(
        select(Appointment).where(Appointment.id == appointment_id)
    )
    appointment = result.scalar_one_or_none()

    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if appointment.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only cancel your own appointments")

    appointment.status = "cancelled"
    await db.commit()
