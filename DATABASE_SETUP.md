# 🗄️ PostgreSQL Database Setup & Migration Guide

## ✅ What We've Done So Far

1. ✅ Created 3 new models:
   - `Doctor` - Stores doctor profiles
   - `Availability` - Manages appointment slots
   - `Review` - Patient reviews and ratings

2. ✅ Updated existing models:
   - `User` - Added relationships
   - `Appointment` - Replaced `doctor_name` with `doctor_id` FK

3. ✅ Updated `models/__init__.py` - Exports all models

---

## 🚀 Step 1: Start PostgreSQL Database

### Option A: With Docker (RECOMMENDED)

**Terminal:**
```powershell
cd c:\Users\HP\Desktop\PROJECTS\NextGen_Founders
docker-compose up postgres -d
```

**Verify it's running:**
```powershell
docker-compose ps
```

You should see: `medai_postgres ... Up (healthy)`

Wait 10-15 seconds for database to be fully initialized.

---

### Option B: Local PostgreSQL Installation

If you already have PostgreSQL installed locally:

1. Make sure PostgreSQL service is running
2. Create database with user:
   ```sql
   -- Connect as admin
   CREATE ROLE medai_user WITH LOGIN PASSWORD 'medai_pass';
   ALTER ROLE medai_user CREATEDB;
   CREATE DATABASE medai_db OWNER medai_user;
   ```
3. Verify connection:
   ```powershell
   psql -U medai_user -d medai_db -h localhost -p 5432
   ```

---

## 📦 Step 2: Install & Setup Alembic

### 2.1: Install Alembic

```powershell
cd c:\Users\HP\Desktop\PROJECTS\NextGen_Founders\backend
pip install alembic
```

### 2.2: Initialize Alembic (only if not already done)

```powershell
alembic init alembic
```

Your folder structure should now be:
```
backend/
├── alembic/
│   ├── versions/                    # Migration files go here
│   ├── env.py                       # Alembic configuration
│   ├── script.py.mako              # Template for migrations
│   └── alembic.ini                 # Settings file
├── app/
│   ├── models/
│   ├── routers/
│   ├── schemas/
│   └── ...
└── requirements.txt
```

### 2.3: Update `alembic.ini`

Open `backend/alembic/alembic.ini` and find line ~30:

**Find this:**
```
sqlalchemy.url = driver://user:password@localhost/dbname
```

**Replace with:**
```
sqlalchemy.url = postgresql://medai_user:medai_pass@localhost/medai_db
```

Save the file.

### 2.4: Update `alembic/env.py`

Replace the entire file with this:

```python
from logging.config import fileConfig
from sqlalchemy import engine_from_config
from sqlalchemy import pool
from alembic import context
from app.database import Base
from app.models.user import User
from app.models.doctor import Doctor
from app.models.appointment import Appointment
from app.models.availability import Availability
from app.models.review import Review

# This is the Alembic Config object
config = context.config

# Interpret the config file for Python logging.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Set the metadata for 'autogenerate' support
target_metadata = Base.metadata

def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode.

    This configures the context with just a URL
    and not an Engine, though an Engine is acceptable
    here as well.  By skipping the Engine creation
    we don't even need a DBAPI to be available.

    Calls to context.execute() here emit the given string to the
    script output.

    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode.

    In this scenario we need to create an Engine
    and associate a connection with the context.

    """
    configuration = config.get_section(config.config_ini_section)
    configuration["sqlalchemy.url"] = "postgresql://medai_user:medai_pass@localhost/medai_db"
    
    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.StaticPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
```

Save the file.

---

## 🔄 Step 3: Create Initial Migration

This command auto-generates a migration file based on your models:

```powershell
cd c:\Users\HP\Desktop\PROJECTS\NextGen_Founders\backend
alembic revision --autogenerate -m "Initial migration: add doctor, availability, review models"
```

**Expected output:**
```
  Generating c:\Users\HP\...\alembic\versions\xxxxx_initial_migration_add_doctor_availability_review_models.py
```

This creates a migration file in `backend/alembic/versions/` directory.

---

## 🎯 Step 4: Apply Migration to Database

This executes the migration and creates all tables:

```powershell
cd c:\Users\HP\Desktop\PROJECTS\NextGen_Founders\backend
alembic upgrade head
```

**Expected output:**
```
INFO  [alembic.runtime.migration] Context impl PostgresqlImpl with dialect postgresql
INFO  [alembic.runtime.migration] Will assume transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade  -> xxxxx, Initial migration
```

---

## ✅ Step 5: Verify Database Creation

Connect to PostgreSQL and verify tables were created:

### Option A: Using psql CLI

```powershell
psql -U medai_user -d medai_db -h localhost -p 5432 -c "\dt"
```

You should see:
```
           List of relations
 Schema |         Name         | Type  | Owner
--------+----------------------+-------+----------
 public | alembic_version      | table | medai_user
 public | appointments         | table | medai_user
 public | availabilities       | table | medai_user
 public | doctors              | table | medai_user
 public | reviews              | table | medai_user
 public | users                | table | medai_user
(6 rows)
```

### Option B: Using DBeaver (GUI)

1. Download DBeaver: https://dbeaver.io/download/
2. Create connection:
   - Host: `localhost`
   - Port: `5432`
   - User: `medai_user`
   - Password: `medai_pass`
   - Database: `medai_db`
3. Navigate to Tables and verify all 6 tables exist

---

## 📋 Table Schema Reference

### `users` table
```
id              | integer (PK)
name            | varchar(100)
email           | varchar(255) UNIQUE
hashed_password | varchar(255)
role            | varchar(50) DEFAULT 'patient'
created_at      | timestamp
updated_at      | timestamp
```

### `doctors` table
```
id                  | integer (PK)
user_id             | integer (FK → users.id) UNIQUE
specialization      | varchar(100)
experience_years    | integer
fees_per_session    | integer
clinic_address      | varchar(255)
clinic_latitude     | float
clinic_longitude    | float
bio                 | text
profile_image_url   | varchar(255)
average_rating      | float DEFAULT 0.0
total_reviews       | integer DEFAULT 0
is_active           | boolean DEFAULT true
created_at          | timestamp
updated_at          | timestamp
```

### `appointments` table
```
id                  | integer (PK)
user_id             | integer (FK → users.id)
doctor_id           | integer (FK → doctors.id)
appointment_date    | date
appointment_time    | varchar(5) [HH:MM]
duration_minutes    | integer DEFAULT 30
reason              | text
status              | varchar(30) DEFAULT 'pending'
notes_from_doctor   | text
created_at          | timestamp
updated_at          | timestamp
```

### `availabilities` table
```
id                      | integer (PK)
doctor_id               | integer (FK → doctors.id)
date                    | date
start_time              | varchar(5) [HH:MM]
end_time                | varchar(5) [HH:MM]
slot_duration_minutes   | integer DEFAULT 30
max_patients            | integer DEFAULT 1
is_available            | boolean DEFAULT true
created_at              | timestamp
updated_at              | timestamp
```

### `reviews` table
```
id              | integer (PK)
doctor_id       | integer (FK → doctors.id)
user_id         | integer (FK → users.id)
appointment_id  | integer (FK → appointments.id)
rating          | integer [1-5]
comment         | text
created_at      | timestamp
updated_at      | timestamp
```

---

## 🚨 Troubleshooting

### Error: "could not connect to server"

**Solution:** PostgreSQL is not running
```powershell
# Check if container is running
docker-compose ps

# Start it
docker-compose up postgres -d
```

### Error: "password authentication failed"

**Solution:** Wrong credentials in alembic.ini or env.py

- Username: `medai_user` (not `postgres`)
- Password: `medai_pass`
- Database: `medai_db`

### Error: "relation already exists"

**Solution:** Tables already exist. You can:

Option 1: Drop and recreate (⚠️ DELETES DATA):
```powershell
alembic downgrade base
alembic upgrade head
```

Option 2: Check existing tables:
```powershell
psql -U medai_user -d medai_db -c "\dt"
```

### Error: "ModuleNotFoundError: No module named 'app'"

**Solution:** Make sure you're in the `backend` directory:
```powershell
cd backend
echo $env:PYTHONPATH  # Should include current directory
```

---

## 📝 Next Steps

Once database is set up:

1. ✅ Database ready
2. Create API schemas (Pydantic models)
3. Create API routes (doctor endpoints, appointment endpoints)
4. Update frontend to use real APIs instead of dummy data

---

## 🔗 Command Quick Reference

```powershell
# Start PostgreSQL
docker-compose up postgres -d

# Check status
docker-compose ps

# Create migration
cd backend
alembic revision --autogenerate -m "Migration description"

# Apply migration
alembic upgrade head

# Rollback migration
alembic downgrade -1

# View migration status
alembic current
alembic history

# Connect to database
psql -U medai_user -d medai_db -h localhost
```

---

## ✨ Success Checklist

- [ ] PostgreSQL container running
- [ ] Alembic initialized and configured
- [ ] Models created and imported
- [ ] Migration script generated
- [ ] Migration applied successfully
- [ ] All 6 tables visible in database
- [ ] Ready for API development
