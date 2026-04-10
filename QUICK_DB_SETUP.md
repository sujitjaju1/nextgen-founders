# ⚡ Quick Start: Database Setup (Copy & Paste Commands)

## 🚀 Complete Setup in 5 Minutes

### Step 1: Start PostgreSQL (30 seconds)

```powershell
cd c:\Users\HP\Desktop\PROJECTS\NextGen_Founders
docker-compose up postgres -d
```

**Wait 10-15 seconds for it to initialize**

Verify:
```powershell
docker-compose ps
```

---

### Step 2: Install/Update Database Dependencies (1 minute)

```powershell
cd c:\Users\HP\Desktop\PROJECTS\NextGen_Founders\backend
pip install --upgrade sqlalchemy asyncpg alembic
```

---

### Step 3: Initialize Alembic (only if first time)

```powershell
# Check if alembic folder already exists
ls alembic

# If NOT found, run this:
alembic init alembic
```

---

### Step 4: Create Migration (30 seconds)

```powershell
cd c:\Users\HP\Desktop\PROJECTS\NextGen_Founders\backend

# This auto-generates migration from your new models
alembic revision --autogenerate -m "Initial migration: add doctor, availability, review models"
```

**Expected Output:**
```
  Generating ...\alembic\versions\xxxxx_initial_migration_add_doctor_availability_review_models.py
```

---

### Step 5: Apply Migration (30 seconds)

```powershell
cd c:\Users\HP\Desktop\PROJECTS\NextGen_Founders\backend

# This creates all tables in PostgreSQL
alembic upgrade head
```

**Expected Output:**
```
INFO  [alembic.runtime.migration] Context impl PostgresqlImpl with dialect postgresql
INFO  [alembic.runtime.migration] Will assume transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade  -> xxxxx, Initial migration
```

---

### Step 6: Verify Tables Created ✅

```powershell
# Option A: Using psql
psql -U medai_user -d medai_db -h localhost -p 5432 -c "\dt"

# You should see:
#  - users
#  - doctors
#  - appointments
#  - availabilities
#  - reviews
#  - alembic_version
```

---

## 📊 Database Status Commands

```powershell
# View current migration version
alembic current

# View all migration history
alembic history --verbose

# List all tables
psql -U medai_user -d medai_db -c "\dt"

# View specific table schema
psql -U medai_user -d medai_db -c "\d doctors"
```

---

## ✨ Complete! You Now Have:

✅ PostgreSQL database running locally  
✅ All 6 tables created (users, doctors, appointments, availabilities, reviews, alembic_version)  
✅ Proper relationships between tables (Foreign Keys)  
✅ Ready for API development  

**Next:** Create Pydantic schemas and API endpoints!
