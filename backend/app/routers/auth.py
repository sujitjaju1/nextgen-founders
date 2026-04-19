from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.user import User
from app.schemas.auth import (
    UserRegister,
    UserLogin,
    TokenResponse,
    UserProfileUpdate,
    UserProfileOut,
)
from app.services.auth_service import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(tags=["Authentication"])


@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegister, db: AsyncSession = Depends(get_db)):
    # Check duplicate email
    result = await db.execute(select(User).where(User.email == payload.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        name=payload.name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return {"message": "Registration successful", "user_id": user.id}


@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token({"sub": str(user.id)})
    return TokenResponse(
        access_token=token,
        user_id=user.id,
        name=user.name,
        email=user.email,
    )


@router.get("/profile", response_model=UserProfileOut)
async def get_my_profile(
    current_user: User = Depends(get_current_user),
):
    return current_user


@router.put("/profile", response_model=UserProfileOut)
async def update_my_profile(
    payload: UserProfileUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from datetime import datetime
    
    if payload.email and payload.email != current_user.email:
        result = await db.execute(select(User).where(User.email == payload.email))
        if result.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Email already registered")

    # Re-fetch strictly within the same session block to avoid any detached states
    result = await db.execute(select(User).where(User.id == current_user.id))
    user_to_update = result.scalar_one()

    if payload.name is not None:
        user_to_update.name = payload.name
    if payload.email is not None:
        user_to_update.email = payload.email
    if payload.gender is not None:
        user_to_update.gender = payload.gender
    if payload.dob is not None:
        if payload.dob == "":
             user_to_update.dob = None
        else:
             try:
                 user_to_update.dob = datetime.strptime(payload.dob, "%Y-%m-%d").date()
             except ValueError:
                 pass
    if payload.address is not None:
        user_to_update.address = payload.address
    if payload.mobile is not None:
        user_to_update.mobile = payload.mobile
    if payload.blood_group is not None:
        user_to_update.blood_group = payload.blood_group
    if payload.allergies is not None:
        user_to_update.allergies = payload.allergies
    if payload.emergency_contact is not None:
        user_to_update.emergency_contact = payload.emergency_contact

    await db.commit()
    await db.refresh(user_to_update)
    return user_to_update
