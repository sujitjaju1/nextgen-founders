from sqlalchemy import Column, Integer, String, Float, Text, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.database import Base


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    specialization = Column(String(100), nullable=False)  # e.g., "Cardiologist"
    experience_years = Column(Integer, nullable=False)
    fees_per_session = Column(Integer, nullable=False)  # in rupees
    clinic_address = Column(String(255), nullable=False)
    clinic_latitude = Column(Float, nullable=True)
    clinic_longitude = Column(Float, nullable=True)
    bio = Column(Text, nullable=True)
    profile_image_url = Column(String(255), nullable=True)
    average_rating = Column(Float, default=0.0)
    total_reviews = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="doctor_profile")
    availabilities = relationship("Availability", back_populates="doctor", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="doctor", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="doctor", cascade="all, delete-orphan")
