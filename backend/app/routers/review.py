from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.models.review import Review
from app.models.doctor import Doctor
from app.models.user import User
from app.schemas.review import ReviewCreate, ReviewOut
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/reviews", tags=["Reviews"])


@router.post("", response_model=ReviewOut, status_code=201)
async def create_review(
    payload: ReviewCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a review for a doctor"""
    # Validate rating
    if payload.rating < 1 or payload.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")

    # Check if doctor exists
    doc_result = await db.execute(select(Doctor).where(Doctor.id == payload.doctor_id))
    doctor = doc_result.scalar_one_or_none()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    # Create review
    review = Review(
        doctor_id=payload.doctor_id,
        user_id=current_user.id,
        appointment_id=payload.appointment_id,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(review)

    # Update doctor's average rating and total reviews
    await db.flush()
    reviews_result = await db.execute(
        select(func.avg(Review.rating), func.count(Review.id)).where(
            Review.doctor_id == payload.doctor_id
        )
    )
    avg_rating, total_reviews = reviews_result.one()
    doctor.average_rating = float(avg_rating) if avg_rating else 0.0
    doctor.total_reviews = int(total_reviews) if total_reviews else 0

    await db.commit()
    await db.refresh(review)

    return ReviewOut(
        id=review.id,
        doctor_id=review.doctor_id,
        user_id=review.user_id,
        appointment_id=review.appointment_id,
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
    )


@router.get("/doctor/{doctor_id}", response_model=list[ReviewOut])
async def get_doctor_reviews(
    doctor_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get all reviews for a doctor"""
    # Check if doctor exists
    doc_result = await db.execute(select(Doctor).where(Doctor.id == doctor_id))
    if not doc_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Doctor not found")

    # Get reviews
    result = await db.execute(
        select(Review).where(Review.doctor_id == doctor_id).order_by(Review.created_at.desc())
    )
    reviews = result.scalars().all()

    return [
        ReviewOut(
            id=r.id,
            doctor_id=r.doctor_id,
            user_id=r.user_id,
            appointment_id=r.appointment_id,
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
        )
        for r in reviews
    ]


@router.get("/my-reviews", response_model=list[ReviewOut])
async def get_my_reviews(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all reviews given by current user"""
    result = await db.execute(
        select(Review).where(Review.user_id == current_user.id).order_by(Review.created_at.desc())
    )
    reviews = result.scalars().all()

    return [
        ReviewOut(
            id=r.id,
            doctor_id=r.doctor_id,
            user_id=r.user_id,
            appointment_id=r.appointment_id,
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
        )
        for r in reviews
    ]


@router.delete("/{review_id}", status_code=204)
async def delete_review(
    review_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a review (only by review author or admin)"""
    result = await db.execute(select(Review).where(Review.id == review_id))
    review = result.scalar_one_or_none()

    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    if review.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only delete your own reviews")

    await db.delete(review)

    # Recalculate doctor rating
    doctor_result = await db.execute(
        select(Doctor).where(Doctor.id == review.doctor_id)
    )
    doctor = doctor_result.scalar_one()

    reviews_result = await db.execute(
        select(func.avg(Review.rating), func.count(Review.id)).where(
            Review.doctor_id == review.doctor_id
        )
    )
    avg_rating, total_reviews = reviews_result.one()
    doctor.average_rating = float(avg_rating) if avg_rating else 0.0
    doctor.total_reviews = int(total_reviews) if total_reviews else 0

    await db.commit()
