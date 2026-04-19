from sqlalchemy import Column, Integer, String, DateTime, Date, Text, func
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default="patient")   # patient | doctor | admin
    gender = Column(String(20), nullable=True)
    dob = Column(Date, nullable=True)
    address = Column(String(255), nullable=True)
    mobile = Column(String(20), nullable=True)
    blood_group = Column(String(5), nullable=True)
    allergies = Column(Text, nullable=True)
    emergency_contact = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    # Ensure the column exists + has an initial value when new rows are inserted.
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    appointments = relationship("Appointment", back_populates="user", cascade="all, delete-orphan")
    doctor_profile = relationship("Doctor", back_populates="user", uselist=False, cascade="all, delete-orphan")