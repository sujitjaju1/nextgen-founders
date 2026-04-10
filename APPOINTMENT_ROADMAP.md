# 🏥 Doctor Appointment System - Complete Implementation Roadmap

## Executive Summary
Convert the dummy doctor booking system into a fully functional, real-time appointment management system with:
- ✅ Real doctor data stored in database
- ✅ User-doctor appointments with proper mappings
- ✅ Availability/slot management
- ✅ Status tracking (pending, confirmed, cancelled)
- ✅ Role-based access (patient, doctor, admin)

---

## 📋 PHASE 1: Database Schema (Backend)

### Step 1.1: Update User Model
**File:** `backend/app/models/user.py`

Current: Basic user with role support
Changes needed:
```python
- Add: phone, address, experience_years (for doctors)
- Add: specialty (for doctors)
- Add: clinic_address, clinic_lat, clinic_lng (for doctors)
- Add: profile_picture_url, bio, average_rating
```

Fields to add:
| Field | Type | Example | Required |
|-------|------|---------|----------|
| phone | String | "+91-9876543210" | For doctors |
| specialization | String | "Cardiologist" | For doctors |
| experience_years | Integer | 12 | For doctors |
| clinic_address | String | "Kothrud, Pune" | For doctors |
| clinic_latitude | Float | 18.5204 | For doctors |
| clinic_longitude | Float | 73.8567 | For doctors |
| bio | Text | "Expert in heart diseases" | Optional |
| profile_image_url | String | URL | Optional |
| average_rating | Float | 4.8 | Computed |
| fees_per_session | Integer | 800 | For doctors |

### Step 1.2: Create Doctor Model (NEW)
**File:** `backend/app/models/doctor.py`

This separates doctor-specific data from generic user data:
```python
class Doctor(Base):
    __tablename__ = "doctors"
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    specialization = Column(String(100), nullable=False)
    experience_years = Column(Integer, nullable=False)
    fees_per_session = Column(Integer, nullable=False)  # in rupees
    clinic_address = Column(String(255), nullable=False)
    clinic_latitude = Column(Float, nullable=False)
    clinic_longitude = Column(Float, nullable=False)
    bio = Column(Text, nullable=True)
    profile_image_url = Column(String(255), nullable=True)
    average_rating = Column(Float, default=0.0)
    total_reviews = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    user = relationship("User", back_populates="doctor_profile")
    availabilities = relationship("Availability", back_populates="doctor")
    appointments = relationship("Appointment", back_populates="doctor")
```

### Step 1.3: Create Availability Model (NEW)
**File:** `backend/app/models/availability.py`

Manages doctor appointment slots:
```python
class Availability(Base):
    __tablename__ = "availabilities"
    
    id = Column(Integer, primary_key=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False, index=True)
    date = Column(Date, nullable=False)  # YYYY-MM-DD
    start_time = Column(String(5), nullable=False)  # HH:MM (24-hour format)
    end_time = Column(String(5), nullable=False)
    slot_duration_minutes = Column(Integer, default=30)  # 15, 30, 45, 60 mins
    max_patients = Column(Integer, default=1)  # How many patients can book same slot
    is_available = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    doctor = relationship("Doctor", back_populates="availabilities")
```

**Example flow:**
- Doctor sets: "Monday, 10:00 AM to 5:00 PM, slots of 30 mins"
- System generates: [10:00, 10:30, 11:00, 11:30, ..., 16:30] (10 slots)

### Step 1.4: Update Appointment Model
**File:** `backend/app/models/appointment.py`

Current issues: Stores doctor_name (string) instead of doctor_id (FK)

Updated model:
```python
class Appointment(Base):
    __tablename__ = "appointments"
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False, index=True)  # NEW FK
    appointment_date = Column(Date, nullable=False)
    appointment_time = Column(String(5), nullable=False)  # HH:MM format
    duration_minutes = Column(Integer, default=30)
    reason = Column(Text, nullable=True)
    status = Column(String(30), default="pending")  # pending, confirmed, completed, cancelled
    notes_from_doctor = Column(Text, nullable=True)  # Doctor can add notes after visit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="appointments")
    doctor = relationship("Doctor", back_populates="appointments")
```

### Step 1.5: Create Review Model (OPTIONAL but recommended)
**File:** `backend/app/models/review.py`

```python
class Review(Base):
    __tablename__ = "reviews"
    
    id = Column(Integer, primary_key=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), nullable=True)
    rating = Column(Integer, nullable=False)  # 1-5 stars
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    doctor = relationship("Doctor")
    user = relationship("User")
    appointment = relationship("Appointment")
```

---

## 🔌 PHASE 2: Backend APIs

### Step 2.1: Doctor Endpoints
**File:** `backend/app/routers/doctor.py` (NEW)

#### 2.1.1: GET /api/doctors - List all doctors
```python
@router.get("/doctors", response_model=list[DoctorListOut])
async def get_all_doctors(
    db: AsyncSession = Depends(get_db),
    specialization: Optional[str] = None,
    city: Optional[str] = None,
    min_rating: Optional[float] = None,
    skip: int = 0,
    limit: int = 20
):
    """
    Get list of all doctors with optional filters
    
    Query Parameters:
    - specialization: "Cardiologist" (exact match)
    - city: Filter by clinic city
    - min_rating: Only doctors with >= rating (e.g., 4.5)
    - skip: Pagination offset
    - limit: Pagination limit
    
    Response: List of doctors with basic info
    """
    # Implementation
```

Response schema:
```python
class DoctorListOut(BaseModel):
    id: int
    user_id: int
    name: str  # from User
    specialization: str
    experience_years: int
    fees_per_session: int
    clinic_address: str
    clinic_latitude: float
    clinic_longitude: float
    average_rating: float
    total_reviews: int
    profile_image_url: Optional[str]
```

#### 2.1.2: GET /api/doctors/{doctor_id} - Get doctor details
```python
@router.get("/doctors/{doctor_id}", response_model=DoctorDetailOut)
async def get_doctor_detail(
    doctor_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed profile of a doctor including:
    - Basic info, experience, specialization
    - Available time slots for next 30 days
    - Recent reviews (top 5)
    - Rating distribution
    """
```

#### 2.1.3: GET /api/doctors/{doctor_id}/availability - Get available slots
```python
@router.get("/doctors/{doctor_id}/availability")
async def get_doctor_availability(
    doctor_id: int,
    start_date: str,  # YYYY-MM-DD
    end_date: str,    # YYYY-MM-DD
    db: AsyncSession = Depends(get_db)
):
    """
    Get available time slots for a doctor between dates
    
    Returns:
    {
        "2024-06-15": ["10:00", "10:30", "11:00"],
        "2024-06-16": ["02:00", "02:30"],
        ...
    }
    """
```

### Step 2.2: Appointment Endpoints
**File:** `backend/app/routers/appointment.py` (UPDATE)

#### 2.2.1: POST /api/appointments/book - Book appointment
```python
@router.post("/appointments/book", response_model=AppointmentOut, status_code=201)
async def book_appointment(
    payload: AppointmentBookRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Book an appointment for logged-in user
    
    Validations:
    ✓ Check if doctor exists and is active
    ✓ Check if time slot is available
    ✓ Prevent double booking (same user, same time)
    ✓ Prevent booking in past
    
    On success:
    - Create appointment record
    - Mark slot as taken
    - Send confirmation email/SMS
    - Return appointment details with confirmation
    """
```

Request schema:
```python
class AppointmentBookRequest(BaseModel):
    doctor_id: int
    appointment_date: str  # YYYY-MM-DD
    appointment_time: str  # HH:MM
    reason: Optional[str] = None
```

#### 2.2.2: GET /api/appointments - Get my appointments
```python
@router.get("/appointments", response_model=list[AppointmentOut])
async def get_my_appointments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    status: Optional[str] = None,  # filter by status
    skip: int = 0,
    limit: int = 20
):
    """
    Get all appointments for logged-in user
    Results sorted by appointment_date (ascending)
    
    Query params:
    - status: "pending", "confirmed", "completed", "cancelled"
    """
```

#### 2.2.3: PATCH /api/appointments/{appointment_id}/cancel - Cancel appointment
```python
@router.patch("/appointments/{appointment_id}/cancel")
async def cancel_appointment(
    appointment_id: int,
    reason: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Cancel own appointment (only patient can cancel their own)
    - Update appointment status to "cancelled"
    - Mark slot as available again
    - Send cancellation email/SMS
    """
```

#### 2.2.4: GET /api/appointments/doctor/{doctor_id} - Doctor's appointments (DOCTOR ROLE)
```python
@router.get("/appointments/doctor/{doctor_id}")
async def get_doctor_appointments(
    doctor_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all appointments for this doctor
    Only doctor themselves can access
    
    Returns: All appointments with patient info
    """
```

### Step 2.3: Doctor Profile Management (DOCTOR ROLE)
**File:** `backend/app/routers/doctor_profile.py` (NEW)

#### 2.3.1: POST /api/doctor/availability - Add availability slots
```python
@router.post("/doctor/availability")
async def add_availability(
    payload: AddAvailabilityRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Doctor adds available time slots
    
    Request:
    {
        "date": "2024-06-15",
        "start_time": "10:00",
        "end_time": "17:00",
        "slot_duration_minutes": 30,
        "max_patients_per_slot": 1
    }
    """
```

#### 2.3.2: DELETE /api/doctor/availability/{availability_id}
#### 2.3.3: PATCH /api/doctor/profile - Update doctor profile

---

## 🎨 PHASE 3: Frontend Components

### Step 3.1: Update Appointment.jsx
**File:** `frontend/src/pages/Appointment.jsx`

Replace dummy data with API calls:
```javascript
// Remove: const DOCTORS_DATA = [...]
// Add: useEffect to fetch doctors from API

useEffect(() => {
    const fetchDoctors = async () => {
        const response = await apiInstance.get('/api/doctors', {
            params: {
                specialization: selectedType === 'All' ? null : selectedType
            }
        });
        setDoctors(response.data);
    };
    
    fetchDoctors();
}, [selectedType]);
```

Changes:
- Remove hardcoded DOCTORS_DATA array
- Fetch doctors from `/api/doctors` endpoint
- Fetch available slots from `/api/doctors/{id}/availability`
- Properly handle user login check before booking

### Step 3.2: Create New Components

#### 3.2.1: DoctorCard.jsx
**File:** `frontend/src/components/DoctorCard.jsx`

Reusable card showing doctor info (extracted from current Appointment.jsx)

#### 3.2.2: DoctorDetailModal.jsx
**File:** `frontend/src/components/DoctorDetailModal.jsx`

Modal showing:
- Full doctor profile
- Experience, specialization
- Patient reviews/ratings
- Available slots calendar
- Book button

#### 3.2.3: AppointmentBookingModal.jsx
**File:** `frontend/src/components/AppointmentBookingModal.jsx`

Booking flow:
1. Select date (calendar picker)
2. Select time (available slots)
3. Enter reason for visit
4. Confirm booking
5. Show confirmation with appointment ID

#### 3.2.4: MyAppointments.jsx
**File:** `frontend/src/pages/MyAppointments.jsx`

Show user's appointments:
- Upcoming appointments
- Past appointments
- Cancelled appointments
- Buttons: View details, Cancel, Reschedule

### Step 3.3: Update API Service
**File:** `frontend/src/api/appointmentService.js` (NEW)

```javascript
const appointmentAPI = {
    getDoctors: (params) => api.get('/doctors', { params }),
    getDoctorDetail: (doctorId) => api.get(`/doctors/${doctorId}`),
    getAvailability: (doctorId, startDate, endDate) => 
        api.get(`/doctors/${doctorId}/availability`, { 
            params: { start_date: startDate, end_date: endDate } 
        }),
    bookAppointment: (data) => api.post('/appointments/book', data),
    getMyAppointments: (status) => 
        api.get('/appointments', { params: { status } }),
    cancelAppointment: (appointmentId, reason) => 
        api.patch(`/appointments/${appointmentId}/cancel`, { reason })
};
```

---

## 📊 Database Schema Diagram

```
┌─────────────┐
│    users    │
├─────────────┤
│ id (PK)     │
│ name        │
│ email       │
│ password    │
│ role        │──────┐
│ phone       │      │
│ address     │      │
└─────────────┘      │
                     │
                     ├─────────────────────┬──────────────┐
                     │                     │              │
            ┌────────▼────────┐  ┌─────────▼───────┐  ┌──▼──────────┐
            │    doctors      │  │  appointments   │  │   reviews   │
            ├─────────────────┤  ├─────────────────┤  ├─────────────┤
            │ id (PK)         │  │ id (PK)         │  │ id (PK)     │
            │ user_id (FK)    │  │ user_id (FK)    │──│ doctor_id   │
            │ specialization  │  │ doctor_id (FK)──│  │ user_id     │
            │ experience_yrs  │  │ appointment_date │  │ rating      │
            │ fees            │  │ appointment_time │  │ comment     │
            │ clinic_address  │  │ reason          │  └─────────────┘
            │ clinic_lat/lng  │  │ status          │
            │ average_rating  │  │ notes_from_doc  │
            │ total_reviews   │  └─────────────────┘
            └───────┬─────────┘
                    │ (1-to-many)
                    │
            ┌───────▼──────────────┐
            │   availabilities     │
            ├──────────────────────┤
            │ id (PK)              │
            │ doctor_id (FK)       │
            │ date                 │
            │ start_time           │
            │ end_time             │
            │ slot_duration_mins   │
            │ max_patients         │
            │ is_available         │
            └──────────────────────┘
```

---

## 🛠️ Implementation Order

### Week 1: Backend Foundation
- [ ] Step 1.1: Update User model
- [ ] Step 1.2: Create Doctor model  
- [ ] Step 1.3: Create Availability model
- [ ] Step 1.4: Update Appointment model
- [ ] Run migrations: `alembic upgrade head`

### Week 2: Backend APIs
- [ ] Step 2.1: Create doctor routes and endpoints
- [ ] Step 2.2: Update appointment endpoints with validations
- [ ] Step 2.3: Add doctor profile management endpoints
- [ ] Write unit tests for APIs

### Week 3: Frontend Foundation
- [ ] Step 3.1: Update Appointment.jsx to use APIs
- [ ] Step 3.2: Create new UI components
- [ ] Step 3.3: Update API service
- [ ] Connect to backend & test

### Week 4: Polish & Deploy
- [ ] Error handling & validation
- [ ] Email notifications (optional)
- [ ] Performance optimization
- [ ] Deploy to production

---

## 🔐 Security Checklist

- [ ] Validate doctor exists before booking
- [ ] Prevent double-booking same slot
- [ ] Prevent booking in past dates
- [ ] Only patient can cancel their own appointments
- [ ] Doctor role validation for availability management
- [ ] Sanitize reason/notes fields (SQL injection protection)
- [ ] Rate limit booking endpoint
- [ ] Add authentication to all endpoints

---

## 📚 Schemas to Create

### Backend (Pydantic)
```python
# For requests & responses
- DoctorListOut
- DoctorDetailOut  
- AppointmentBookRequest
- AppointmentOut
- AvailabilityOut
- ReviewOut
- AddAvailabilityRequest
```

### Frontend (State Management)
```javascript
// In components/contexts
- Doctor listing state
- Selected doctor state
- Appointment booking form state  
- User appointments state
- Filters (specialization, rating, etc.)
```

---

## 🚀 Quick Start Checklist

- [ ] Backend: Create models (/models directory)
- [ ] Backend: Create schemas (/schemas directory)  
- [ ] Backend: Create routers (/routers directory)
- [ ] Frontend: Replace dummy with API calls
- [ ] Database: Run migrations
- [ ] Test: Manual API testing with Postman
- [ ] Test: Frontend integration testing
- [ ] Deploy: Docker containers

---

## 📞 Contact & Support

Once you implement this, you'll have:
✅ Real doctor database
✅ Proper appointment mappings (User -> Doctor -> Appointments)
✅ Slot management system
✅ Complete API for all operations
✅ Professional booking flow

Would you like help implementing any specific phase?
