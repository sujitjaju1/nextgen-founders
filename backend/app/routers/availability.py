from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from app.database import get_db
from app.models.availability import Availability
from app.models.doctor import Doctor
from app.models.user import User
from app.schemas.availability import AvailabilityCreate, AvailabilityOut
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/availability", tags=["Availability"])


@router.post("", response_model=AvailabilityOut, status_code=201)
async def create_availability(
    payload: AvailabilityCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create availability slot for a doctor"""
    # Ensure current user is a doctor
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can create availability")

    # Get doctor profile
    doc_result = await db.execute(select(Doctor).where(Doctor.user_id == current_user.id))
    doctor = doc_result.scalar_one_or_none()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    # Validate time format
    try:
        datetime.strptime(payload.start_time, "%H:%M")
        datetime.strptime(payload.end_time, "%H:%M")
    except ValueError:
        raise HTTPException(status_code=400, detail="Time format must be HH:MM")

    # Create availability
    availability = Availability(
        doctor_id=doctor.id,
        date=datetime.strptime(payload.date, "%Y-%m-%d").date(),
        start_time=payload.start_time,
        end_time=payload.end_time,
        slot_duration_minutes=payload.slot_duration_minutes,
        max_patients=payload.max_patients,
    )
    db.add(availability)
    await db.commit()
    await db.refresh(availability)

    return AvailabilityOut(
        id=availability.id,
        doctor_id=availability.doctor_id,
        date=availability.date,
        start_time=availability.start_time,
        end_time=availability.end_time,
        slot_duration_minutes=availability.slot_duration_minutes,
        max_patients=availability.max_patients,
        is_available=availability.is_available,
        created_at=availability.created_at,
    )


@router.get("/doctor/{doctor_id}", response_model=list[AvailabilityOut])
async def get_doctor_availability(
    doctor_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get availability slots for a doctor"""
    # Check if doctor exists
    doc_result = await db.execute(select(Doctor).where(Doctor.id == doctor_id))
    if not doc_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Doctor not found")

    # Get availability
    result = await db.execute(
        select(Availability)
        .where(Availability.doctor_id == doctor_id)
        .order_by(Availability.date, Availability.start_time)
    )
    availabilities = result.scalars().all()

    return [
        AvailabilityOut(
            id=a.id,
            doctor_id=a.doctor_id,
            date=a.date,
            start_time=a.start_time,
            end_time=a.end_time,
            slot_duration_minutes=a.slot_duration_minutes,
            max_patients=a.max_patients,
            is_available=a.is_available,
            created_at=a.created_at,
        )
        for a in availabilities
    ]


@router.get("/my-availability", response_model=list[AvailabilityOut])
async def get_my_availability(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get availability slots for current doctor"""
    # Ensure current user is a doctor
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can view their availability")

    # Get doctor profile
    doc_result = await db.execute(select(Doctor).where(Doctor.user_id == current_user.id))
    doctor = doc_result.scalar_one_or_none()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    # Get availability
    result = await db.execute(
        select(Availability)
        .where(Availability.doctor_id == doctor.id)
        .order_by(Availability.date, Availability.start_time)
    )
    availabilities = result.scalars().all()

    return [
        AvailabilityOut(
            id=a.id,
            doctor_id=a.doctor_id,
            date=a.date,
            start_time=a.start_time,
            end_time=a.end_time,
            slot_duration_minutes=a.slot_duration_minutes,
            max_patients=a.max_patients,
            is_available=a.is_available,
            created_at=a.created_at,
        )
        for a in availabilities
    ]


@router.put("/{availability_id}", response_model=AvailabilityOut)
async def update_availability(
    availability_id: int,
    payload: AvailabilityCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update availability slot"""
    # Ensure current user is a doctor
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can update availability")

    # Get availability
    result = await db.execute(
        select(Availability).where(Availability.id == availability_id)
    )
    availability = result.scalar_one_or_none()
    if not availability:
        raise HTTPException(status_code=404, detail="Availability not found")

    # Check ownership
    doc_result = await db.execute(
        select(Doctor).where(Doctor.id == availability.doctor_id)
    )
    doctor = doc_result.scalar_one()
    if doctor.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only update your own availability")

    # Update
    availability.date = datetime.strptime(payload.date, "%Y-%m-%d").date()
    availability.start_time = payload.start_time
    availability.end_time = payload.end_time
    availability.slot_duration_minutes = payload.slot_duration_minutes
    availability.max_patients = payload.max_patients

    await db.commit()
    await db.refresh(availability)

    return AvailabilityOut(
        id=availability.id,
        doctor_id=availability.doctor_id,
        date=availability.date,
        start_time=availability.start_time,
        end_time=availability.end_time,
        slot_duration_minutes=availability.slot_duration_minutes,
        max_patients=availability.max_patients,
        is_available=availability.is_available,
        created_at=availability.created_at,
    )


@router.delete("/{availability_id}", status_code=204)
async def delete_availability(
    availability_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete availability slot"""
    # Ensure current user is a doctor
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can delete availability")

    # Get availability
    result = await db.execute(
        select(Availability).where(Availability.id == availability_id)
    )
    availability = result.scalar_one_or_none()
    if not availability:
        raise HTTPException(status_code=404, detail="Availability not found")

    # Check ownership
    doc_result = await db.execute(
        select(Doctor).where(Doctor.id == availability.doctor_id)
    )
    doctor = doc_result.scalar_one()
    if doctor.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only delete your own availability")

    await db.delete(availability)
    await db.commit()
