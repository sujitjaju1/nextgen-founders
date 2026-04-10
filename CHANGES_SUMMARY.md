# 📋 Summary: Database Setup & Model Changes

## 📁 Files Created (NEW)

### 3 New Database Models:

1. **`backend/app/models/doctor.py`** ✨
   ```python
   class Doctor(Base):
       - user_id (FK to users)
       - specialization, experience_years, fees_per_session
       - clinic_address, clinic_latitude, clinic_longitude
       - bio, profile_image_url
       - average_rating, total_reviews
       - is_active flag
   ```

2. **`backend/app/models/availability.py`** ✨
   ```python
   class Availability(Base):
       - doctor_id (FK to doctors)
       - date, start_time, end_time
       - slot_duration_minutes (15/30/45/60)
       - max_patients_per_slot
       - is_available flag
   ```

3. **`backend/app/models/review.py`** ✨
   ```python
   class Review(Base):
       - doctor_id (FK to doctors)
       - user_id (FK to users)
       - appointment_id (FK to appointments, optional)
       - rating (1-5 stars)
       - comment
   ```

### Documentation Files:

4. **`APPOINTMENT_ROADMAP.md`** 📚
   - Complete implementation roadmap with 4 phases
   - Database schema details
   - All API endpoints
   - Frontend component breakdown

5. **`DATABASE_SETUP.md`** 📚
   - Detailed PostgreSQL setup guide
   - Alembic configuration instructions
   - Troubleshooting guide
   - Schema reference for all tables

6. **`QUICK_DB_SETUP.md`** ⚡
   - Quick copy-paste commands
   - 5-minute setup instructions
   - Status verification commands

---

## 📝 Files Updated (MODIFIED)

### 1. **`backend/app/models/user.py`**

**Changes:**
- Added `updated_at` timestamp field
- Added relationships:
  ```python
  appointments = relationship("Appointment", back_populates="user")
  doctor_profile = relationship("Doctor", back_populates="user", uselist=False)
  ```

**Before:**
```python
class User(Base):
    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default="patient")
    created_at = Column(DateTime())
```

**After:**
```python
class User(Base):
    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default="patient")
    created_at = Column(DateTime())
    updated_at = Column(DateTime(), onupdate=func.now())
    
    # Relationships
    appointments = relationship("Appointment", back_populates="user")
    doctor_profile = relationship("Doctor", back_populates="user", uselist=False)
```

---

### 2. **`backend/app/models/appointment.py`**

**Major Changes:**
- ❌ Removed: `doctor_name` and `specialty` fields
- ✅ Added: `doctor_id` foreign key
- ✅ Changed: `appointment_date` from String to Date
- ✅ Changed: `appointment_time` to HH:MM format (String(5))
- ✅ Added: `duration_minutes`, `notes_from_doctor`, `updated_at`
- ✅ Added: Relationships to User and Doctor

**Before:**
```python
class Appointment(Base):
    __tablename__ = "appointments"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    doctor_name = Column(String(100), nullable=False)  # ❌ String!
    specialty = Column(String(100), nullable=False)    # ❌ Duplicate!
    appointment_date = Column(String(50), nullable=False)  # ❌ String!
    appointment_time = Column(String(20), nullable=False)
    reason = Column(Text, nullable=True)
    status = Column(String(30), default="pending")
    created_at = Column(DateTime())
```

**After:**
```python
class Appointment(Base):
    __tablename__ = "appointments"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    doctor_id = Column(Integer, ForeignKey("doctors.id"))  # ✅ FK!
    appointment_date = Column(Date)                        # ✅ Date!
    appointment_time = Column(String(5))                   # ✅ HH:MM!
    duration_minutes = Column(Integer, default=30)        # ✅ New
    reason = Column(Text, nullable=True)
    status = Column(String(30), default="pending")
    notes_from_doctor = Column(Text, nullable=True)       # ✅ New
    created_at = Column(DateTime())
    updated_at = Column(DateTime())                        # ✅ New
    
    # Relationships
    user = relationship("User", back_populates="appointments")
    doctor = relationship("Doctor", back_populates="appointments")
```

---

### 3. **`backend/app/models/__init__.py`**

**Before:**
```python
# models package
```

**After:**
```python
# models package
from app.models.user import User
from app.models.doctor import Doctor
from app.models.appointment import Appointment
from app.models.availability import Availability
from app.models.review import Review

__all__ = ["User", "Doctor", "Appointment", "Availability", "Review"]
```

---

## 🗄️ Database Changes

### Tables Created:
- ✨ `doctors` - Doctor profiles
- ✨ `availabilities` - Appointment slots
- ✨ `reviews` - Patient ratings

### Tables Updated:
- 📝 `users` - Added `updated_at` column
- 📝 `appointments` - Replaced `doctor_name` with `doctor_id` FK, changed date format

### Foreign Key Relationships:
```
users → (1 user can have 1 doctor profile)
  ↓
doctors → (1 doctor can have many appointments)
  ↓
appointments ← (1 appointment links 1 user + 1 doctor)
  ↓
reviews ← (optional review after appointment)

doctors → (1 doctor can have many availability slots)
  ↓
availabilities (each slot can be booked)
```

---

## 🎯 Next Steps

### Phase 2: Create Pydantic Schemas
Create request/response models in `backend/app/schemas/`:
- `DoctorCreate`, `DoctorOut`, `DoctorListOut`
- `AvailabilityCreate`, `AvailabilityOut`
- `AppointmentBookRequest` (update with new fields)
- `ReviewCreate`, `ReviewOut`

### Phase 3: Create API Endpoints
Create routers in `backend/app/routers/`:
- `doctor.py` - List, filter, detail endpoints
- `appointment.py` - Update existing endpoints
- `availability.py` - Manage doctor slots

### Phase 4: Frontend Integration
Update frontend components:
- Replace `DOCTORS_DATA` with API calls
- Create booking flow components
- Add appointment management page

---

## 🔗 Table of Contents

| Document | Purpose |
|----------|---------|
| [APPOINTMENT_ROADMAP.md](../APPOINTMENT_ROADMAP.md) | Complete implementation plan with phases |
| [DATABASE_SETUP.md](../DATABASE_SETUP.md) | Detailed setup & migration guide |
| [QUICK_DB_SETUP.md](../QUICK_DB_SETUP.md) | Quick copy-paste commands |

---

## ✅ Verification Checklist

After running migrations, verify:

```powershell
# Connect to database
psql -U medai_user -d medai_db -h localhost

# List all tables
medai_db=# \dt

# Should show:
#  - public | appointments  | table | medai_user
#  - public | availabilities | table | medai_user
#  - public | doctors          | table | medai_user
#  - public | reviews          | table | medai_user
#  - public | users            | table | medai_user
#  - public | alembic_version  | table | medai_user

# View table structure
medai_db=# \d doctors
medai_db=# \d appointments
medai_db=# \d availabilities

# Exit
medai_db=# \q
```

---

## 🚀 Ready to Proceed?

✅ Models created  
✅ Database configured  
⏳ Next: Set up Alembic and run migrations  

Follow [QUICK_DB_SETUP.md](../QUICK_DB_SETUP.md) for 5-minute setup!
