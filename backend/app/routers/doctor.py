from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.user import User
from app.models.doctor import Doctor
from app.schemas.doctor import (
    DoctorRegister,
    DoctorLogin,
    DoctorOut,
    DoctorTokenResponse,
    DoctorProfileCreate,
)
from app.services.auth_service import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)

router = APIRouter(prefix="/doctor", tags=["Doctor"])


@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
async def register_doctor(payload: DoctorRegister, db: AsyncSession = Depends(get_db)):
    """Register a new doctor"""
    # Check duplicate email
    result = await db.execute(select(User).where(User.email == payload.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    # Create user account for doctor
    user = User(
        name=payload.name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        role="doctor",
    )
    db.add(user)
    await db.flush()  # Get user.id without committing

    # Create doctor profile
    doctor = Doctor(
        user_id=user.id,
        name=payload.name,
        specialization=payload.specialization,
        experience_years=payload.experience_years,
        fees_per_session=payload.fees_per_session,
        clinic_address=payload.clinic_address,
    )
    db.add(doctor)
    await db.commit()

    return {"message": "Doctor registration successful", "doctor_id": doctor.id}


@router.post("/login", response_model=DoctorTokenResponse)
async def login_doctor(payload: DoctorLogin, db: AsyncSession = Depends(get_db)):
    """Login a doctor"""
    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if user.role != "doctor":
        raise HTTPException(status_code=403, detail="This account is not a doctor account")

    # Get doctor profile
    doc_result = await db.execute(select(Doctor).where(Doctor.user_id == user.id))
    doctor = doc_result.scalar_one_or_none()

    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    token = create_access_token({"sub": str(user.id)})
    return DoctorTokenResponse(
        access_token=token,
        doctor_id=doctor.id,
        user_id=user.id,
        name=user.name,
        email=user.email,
        specialization=doctor.specialization,
    )


@router.get("/profile/{doctor_id}", response_model=DoctorOut)
async def get_doctor_profile(doctor_id: int, db: AsyncSession = Depends(get_db)):
    """Get doctor profile by doctor id"""
    result = await db.execute(select(Doctor).where(Doctor.id == doctor_id))
    doctor = result.scalar_one_or_none()

    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    # Get user info
    user_result = await db.execute(select(User).where(User.id == doctor.user_id))
    user = user_result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Doctor user record not found")

    return DoctorOut(
        id=doctor.id,
        user_id=doctor.user_id,
        name=user.name,
        email=user.email,
        specialization=doctor.specialization,
        experience_years=doctor.experience_years,
        fees_per_session=doctor.fees_per_session,
        clinic_address=doctor.clinic_address,
        clinic_latitude=doctor.clinic_latitude,
        clinic_longitude=doctor.clinic_longitude,
        bio=doctor.bio,
        profile_image_url=doctor.profile_image_url,
        average_rating=doctor.average_rating,
        total_reviews=doctor.total_reviews,
        is_active=doctor.is_active,
    )


@router.get("/list", response_model=list[DoctorOut])
async def list_all_doctors(db: AsyncSession = Depends(get_db)):
    """Get list of all doctors"""
    result = await db.execute(select(Doctor))
    doctors = result.scalars().all()

    doctor_list = []
    for doctor in doctors:
        user_result = await db.execute(
            select(User).where(User.id == doctor.user_id)
        )
        user = user_result.scalar_one_or_none()
        if not user:
            continue

        doctor_list.append(
            DoctorOut(
                id=doctor.id,
                user_id=doctor.user_id,
                name=user.name,
                email=user.email,
                specialization=doctor.specialization,
                experience_years=doctor.experience_years,
                fees_per_session=doctor.fees_per_session,
                clinic_address=doctor.clinic_address,
                clinic_latitude=doctor.clinic_latitude,
                clinic_longitude=doctor.clinic_longitude,
                bio=doctor.bio,
                profile_image_url=doctor.profile_image_url,
                average_rating=doctor.average_rating,
                total_reviews=doctor.total_reviews,
                is_active=doctor.is_active,
            )
        )

    return doctor_list


@router.put("/profile", response_model=DoctorOut)
async def update_doctor_profile(
    payload: DoctorProfileCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update doctor profile"""
    # Ensure current user is a doctor
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can update doctor profile")

    # Get doctor profile
    result = await db.execute(select(Doctor).where(Doctor.user_id == current_user.id))
    doctor = result.scalar_one_or_none()

    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    # Update fields
    doctor.name = payload.name
    doctor.specialization = payload.specialization
    doctor.experience_years = payload.experience_years
    doctor.fees_per_session = payload.fees_per_session
    doctor.clinic_address = payload.clinic_address

    await db.commit()
    await db.refresh(doctor)

    return DoctorOut(
        id=doctor.id,
        user_id=doctor.user_id,
        name=current_user.name,
        email=current_user.email,
        specialization=doctor.specialization,
        experience_years=doctor.experience_years,
        fees_per_session=doctor.fees_per_session,
        clinic_address=doctor.clinic_address,
        clinic_latitude=doctor.clinic_latitude,
        clinic_longitude=doctor.clinic_longitude,
        bio=doctor.bio,
        profile_image_url=doctor.profile_image_url,
        average_rating=doctor.average_rating,
        total_reviews=doctor.total_reviews,
        is_active=doctor.is_active,
    )
