import asyncio
from sqlalchemy import delete

from app.database import AsyncSessionLocal
from app.models.user import User
from app.models.doctor import Doctor
from app.models.appointment import Appointment
from app.models.review import Review
from app.services.auth_service import hash_password

DEFAULT_PASSWORD = "Password123!"

DOCTORS = [
    {
        "name": "Dr. Asha Verma",
        "email": "asha.verma@healthcare.com",
        "password": DEFAULT_PASSWORD,
        "specialization": "Cardiologist",
        "experience_years": 12,
        "fees_per_session": 1200,
        "clinic_address": "NeuroCare Clinic, Pune",
        "clinic_latitude": 18.5204,
        "clinic_longitude": 73.8567,
        "bio": "Senior cardiologist with over a decade of experience in heart health and preventive care.",
    },
    {
        "name": "Dr. Rahul Mehta",
        "email": "rahul.mehta@healthcare.com",
        "password": DEFAULT_PASSWORD,
        "specialization": "General",
        "experience_years": 8,
        "fees_per_session": 800,
        "clinic_address": "City Medical Center, Pune",
        "clinic_latitude": 18.5240,
        "clinic_longitude": 73.8570,
        "bio": "Compassionate general physician focused on family care and continuity for every patient.",
    },
    {
        "name": "Dr. Sneha Kapoor",
        "email": "sneha.kapoor@healthcare.com",
        "password": DEFAULT_PASSWORD,
        "specialization": "Dermatologist",
        "experience_years": 10,
        "fees_per_session": 950,
        "clinic_address": "SkinWorks Clinic, Pune",
        "clinic_latitude": 18.5215,
        "clinic_longitude": 73.8550,
        "bio": "Experienced dermatologist specializing in skin health, acne, and cosmetic dermatology.",
    },
]


async def main():
    async with AsyncSessionLocal() as session:
        print("Cleaning existing doctor records...")
        await session.execute(delete(Appointment))
        await session.execute(delete(Review))
        await session.execute(delete(Doctor))
        await session.execute(delete(User).where(User.role == "doctor"))
        await session.commit()

        created = []
        for doctor_data in DOCTORS:
            user = User(
                name=doctor_data["name"],
                email=doctor_data["email"],
                hashed_password=hash_password(doctor_data["password"]),
                role="doctor",
            )
            session.add(user)
            await session.flush()

            doctor = Doctor(
                user_id=user.id,
                name=doctor_data["name"],
                specialization=doctor_data["specialization"],
                experience_years=doctor_data["experience_years"],
                fees_per_session=doctor_data["fees_per_session"],
                clinic_address=doctor_data["clinic_address"],
                clinic_latitude=doctor_data.get("clinic_latitude"),
                clinic_longitude=doctor_data.get("clinic_longitude"),
                bio=doctor_data["bio"],
            )
            session.add(doctor)
            created.append((user.email, doctor.specialization))

        await session.commit()

    print("Seed complete. Doctors created:")
    for email, specialization in created:
        print(f"  - {email} ({specialization})")
    print("Use the doctor login email + Password123! to sign in.")


if __name__ == "__main__":
    asyncio.run(main())
