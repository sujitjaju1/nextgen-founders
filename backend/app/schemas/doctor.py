from pydantic import BaseModel, EmailStr
from typing import Optional


class DoctorRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    specialization: str
    experience_years: int
    fees_per_session: int
    clinic_address: str
    clinic_latitude: Optional[float] = None
    clinic_longitude: Optional[float] = None
    bio: Optional[str] = None
    profile_image_url: Optional[str] = None


class DoctorLogin(BaseModel):
    email: EmailStr
    password: str


class DoctorProfileCreate(BaseModel):
    name: str
    specialization: str
    experience_years: int
    fees_per_session: int
    clinic_address: str
    clinic_latitude: Optional[float] = None
    clinic_longitude: Optional[float] = None
    bio: Optional[str] = None
    profile_image_url: Optional[str] = None
    is_active: Optional[bool] = True


class DoctorOut(BaseModel):
    id: int
    user_id: int
    name: str
    email: str
    specialization: str
    experience_years: int
    fees_per_session: int
    clinic_address: str
    clinic_latitude: Optional[float]
    clinic_longitude: Optional[float]
    bio: Optional[str]
    profile_image_url: Optional[str]
    average_rating: float
    total_reviews: int
    is_active: bool

    class Config:
        from_attributes = True

    class Config:
        from_attributes = True


class DoctorTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    doctor_id: int
    user_id: int
    name: str
    email: str
    specialization: str
