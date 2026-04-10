from sqlalchemy import Column, Integer, String, Date, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.database import Base


class Availability(Base):
    __tablename__ = "availabilities"

    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False, index=True)
    date = Column(Date, nullable=False)  # YYYY-MM-DD
    start_time = Column(String(5), nullable=False)  # HH:MM (24-hour format)
    end_time = Column(String(5), nullable=False)
    slot_duration_minutes = Column(Integer, default=30)  # 15, 30, 45, or 60 mins
    max_patients = Column(Integer, default=1)  # How many patients can book same slot
    is_available = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    doctor = relationship("Doctor", back_populates="availabilities")
