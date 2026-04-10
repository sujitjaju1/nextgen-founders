# Backend – MedicalAI Platform

PostgreSQL is required for the backend (register, login, appointments). MongoDB is used for storing prediction results.

---

## 1. Set up PostgreSQL (required)

### Option A: Using Docker (easiest)

From the **project root** (where `docker-compose.yml` lives):

```powershell
docker-compose up -d postgres mongo
```

This starts PostgreSQL on `localhost:5432` and MongoDB on `localhost:27017` with the user/db from your `.env`:

- **PostgreSQL:** user `medai_user`, password `medai_pass`, database `medai_db`
- Your `backend/.env` already has `DATABASE_URL=postgresql+asyncpg://medai_user:medai_pass@localhost:5432/medai_db`

No extra setup needed. Wait ~10 seconds for Postgres to be ready, then start the backend.

### Option B: Install PostgreSQL on Windows

1. Install [PostgreSQL for Windows](https://www.postgresql.org/download/windows/) (e.g. from EDB installer).
2. During setup, set a password for the `postgres` user and note the port (default 5432).
3. Open **pgAdmin** or **psql** and create the database and user:

```sql
CREATE USER medai_user WITH PASSWORD 'medai_pass';
CREATE DATABASE medai_db OWNER medai_user;
GRANT ALL PRIVILEGES ON DATABASE medai_db TO medai_user;
```

4. In `backend/.env` set:

```env
DATABASE_URL=postgresql+asyncpg://medai_user:medai_pass@localhost:5432/medai_db
```

---

## 2. Start the backend

**Use the project’s venv** so Python finds FastAPI and other deps.

### Option 1: Activate venv, then run

```powershell
cd backend
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt   # first time only
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Option 2: Use venv Python without activating

```powershell
cd backend
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

If you see `ModuleNotFoundError: No module named 'fastapi'`, the venv is not being used. Use one of the options above.

---

## 3. Check that it worked

- **Health:** http://localhost:8000/ → `{"status":"ok",...}`
- **Register:** POST http://localhost:8000/register with `{"name":"Test","email":"test@test.com","password":"test123"}`
- **API docs:** http://localhost:8000/docs

If register returns 500, PostgreSQL is not running or `DATABASE_URL` in `.env` is wrong (host, port, user, password, db name).

---

## API docs

- Swagger: http://localhost:8000/docs  
- ReDoc: http://localhost:8000/redoc  
