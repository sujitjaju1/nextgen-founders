# NextGen Founders - Medical AI Platform

A full-stack healthcare platform combining AI-assisted diagnostics, medical chat, report comparison, and appointment workflows.

## What this project includes

- FastAPI backend
- JWT authentication
- Image, symptom, lab, brain tumor, ECG, and TB prediction APIs
- Translation API
- PDF lab report comparison API
- Appointment booking and appointment history APIs
- React + Vite frontend with protected routes, diagnostics UI, chatbot, report compare, pharmacy/cart, and doctor dashboard UI
- PostgreSQL for core relational data
- MongoDB for AI result storage workflows

## Repository structure

```text
NextGen_Founders/
|- backend/
|  |- app/
|  |  |- main.py
|  |  |- config.py
|  |  |- database.py
|  |  |- routers/
|  |  |- models/
|  |  |- schemas/
|  |  \- services/
|  |- requirements.txt
|  |- Dockerfile
|  \- run.ps1
|- frontend/
|  |- src/
|  |- package.json
|  |- vite.config.js
|  \- Dockerfile
|- aarogya_ai_integration/
|- docs/
|- models/
|- docker-compose.yml
\- README.md
```

## Current architecture

### Backend

- Framework: FastAPI
- Entry point: backend/app/main.py
- Databases: PostgreSQL (SQLAlchemy async) and MongoDB (Motor async)
- Auth: JWT token generation and verification with HTTP Bearer protected routes
- Model loading: AI models are loaded once at startup via app.services.ml_models.load_models()

### Frontend

- Framework: React 18 + Vite
- API client: frontend/src/api/axios.js
- JWT is attached automatically if medai_token exists in localStorage
- Route protection is handled in frontend/src/components/ProtectedRoute.jsx

## Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL 15+
- MongoDB 7+
- Optional: Docker Desktop (recommended for easiest DB/service setup)

## Quick start (local development)

### 1) Backend setup

From project root:

```powershell
cd backend

# If venv does not exist
python -m venv venv

# Activate
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Start backend
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Alternative starter script:

```powershell
cd backend
powershell -ExecutionPolicy Bypass -File .\run.ps1
```

Backend docs:

- Swagger: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### 2) Frontend setup

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL:

- http://localhost:5173

Important local note:

- frontend/vite.config.js currently proxies /api to http://backend:8000 (docker service name).
- For non-Docker local runs, change target to http://localhost:8000.

## Docker setup (full stack)

From project root:

```powershell
docker compose up --build
```

Services:

- Frontend dev server: http://localhost:5173
- FastAPI backend: http://localhost:8000
- PostgreSQL: localhost:5432
- MongoDB: localhost:27017

Notes:

- docker-compose mounts ./models to /app/models in backend container (read-only)
- Backend code is mounted for live reload

## Environment configuration

Primary backend configuration lives in:

- backend/.env
- backend/.env.example

Key environment values:

- APP_NAME
- DEBUG
- DATABASE_URL
- MONGO_URL
- MONGO_DB
- SECRET_KEY
- ALGORITHM
- ACCESS_TOKEN_EXPIRE_MINUTES
- IMAGE_MODEL_PATH
- SYMPTOM_MODEL_PATH
- LAB_MODEL_PATH
- BRAIN_TUMOR_MODEL_PATH
- ECG_MODEL_PATH
- TB_MODEL_PATH
- GEMINI_API_KEY
- ALLOWED_ORIGINS

## API reference (verified from source)

### Health

- GET /

Returns basic service status.

### Authentication

- POST /register
- POST /login

### Predictions

- POST /predict-image
- POST /predict-symptom
- POST /predict-lab
- POST /predict-brain-tumor
- POST /predict-ecg
- POST /predict-tb

Notes:

- File size limit is 10 MB in prediction endpoints
- Allowed image types: JPEG, PNG, WEBP, BMP
- /predict-lab also accepts PDF

### Chatbot (protected)

- POST /chatbot

Requires Bearer token.

### Appointments (protected)

- POST /book-appointment
- GET /appointments

Requires Bearer token.

### Translation

- POST /translate

Uses MyMemory provider with deep-translator fallback.

### Report comparison

- POST /api/compare-reports

Accepts 2 PDF files: report1 and report2.

## Data layer notes

- PostgreSQL tables are initialized at backend startup via Base.metadata.create_all
- MongoDB connection is initialized at startup and closed on shutdown
- Model files can be loaded from backend/models and backend/app/models

## Known implementation status

- Appointment frontend now loads live doctor profiles from `/doctor/list`
- Booking API expects doctor_id to exist in database, so seeded doctor data is needed for successful real booking
- Use `backend/seed_doctors.py` to delete existing doctor users and add three new seeded doctors
- Run `python backend/seed_doctors.py` from the repository root to seed the sample doctors
- Report comparison UI posts directly to http://localhost:8000/api/compare-reports instead of axios /api proxy

## Troubleshooting

- ModuleNotFoundError for backend packages: ensure backend venv is activated and pip install -r requirements.txt completed
- Login/register fails with DB errors: confirm PostgreSQL is running and DATABASE_URL is correct
- 401 from protected endpoints: verify medai_token exists and is valid
- Frontend API requests fail locally: update frontend/vite.config.js proxy target from http://backend:8000 to http://localhost:8000
- Prediction endpoints return mock-like responses: confirm model files exist at configured model paths
- Compare reports fails with CORS/network issues: confirm backend is running at localhost:8000 (current component uses direct URL)

## Helpful docs in this repo

- DATABASE_SETUP.md
- QUICK_DB_SETUP.md
- APPOINTMENT_ROADMAP.md
- CHANGES_SUMMARY.md

## Tech stack

- Backend: FastAPI, SQLAlchemy, Motor, Pydantic, TensorFlow, scikit-learn
- Frontend: React, Vite, Tailwind, Framer Motion, Axios
- Databases: PostgreSQL, MongoDB
- Containerization: Docker, Docker Compose

## License and safety note

This project is intended for educational and prototyping purposes. AI outputs are supportive and should not be used as a substitute for licensed medical diagnosis.