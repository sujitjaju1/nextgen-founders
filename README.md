# 🏥 MedicalAI Platform

> A full-stack, production-ready Medical AI platform for image classification, symptom prediction, lab report analysis, AI chatbot, and appointment booking.

## 📁 Complete Folder Structure

```
NextGen_Founders/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py            # FastAPI app + startup events
│   │   ├── config.py          # Pydantic Settings (reads .env)
│   │   ├── database.py        # PostgreSQL (SQLAlchemy) + MongoDB (Motor)
│   │   ├── models/
│   │   │   ├── user.py        # User ORM model
│   │   │   └── appointment.py # Appointment ORM model
│   │   ├── schemas/
│   │   │   ├── auth.py        # Register/Login/Token schemas
│   │   │   └── appointment.py # Appointment schemas
│   │   ├── routers/
│   │   │   ├── auth.py        # POST /register, POST /login
│   │   │   ├── predict.py     # POST /predict-image|symptom|lab
│   │   │   ├── chatbot.py     # POST /chatbot
│   │   │   └── appointment.py # POST /book-appointment, GET /appointments
│   │   └── services/
│   │       ├── ml_models.py   # Load & infer all 3 models
│   │       ├── auth_service.py
│   │       └── chatbot_service.py
│   ├── models/                # 👈 Place your .h5/.pkl files HERE
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/axios.js
│   │   ├── context/AuthContext.jsx
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── ResultCard.jsx
│   │   └── pages/
│   │       ├── Login.jsx / Register.jsx
│   │       ├── Dashboard.jsx
│   │       ├── ImageUpload.jsx
│   │       ├── SymptomForm.jsx
│   │       ├── LabUpload.jsx
│   │       ├── AIResult.jsx
│   │       ├── Chatbot.jsx
│   │       └── Appointment.jsx
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── Dockerfile
│   └── .env.example
├── docker-compose.yml
└── README.md
```

---

## 🔑 Step 1 – Place Your Model Files

Copy your 3 trained model files into `backend/models/`:

```
backend/models/
├── image_model.h5
├── symptom_model.pkl
└── lab_model.pkl
```

> The backend loads these automatically at startup. If a file is missing, the endpoint returns a clearly labelled **mock** response so the rest of the app still works.

---

## ⚙️ Step 2 – Configure Environment Variables

```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env and set:
#   DATABASE_URL, MONGO_URL, SECRET_KEY, OPENAI_API_KEY (optional)

# Frontend
cp frontend/.env.example frontend/.env
# VITE_API_URL defaults to /api which is proxied through Vite dev server
```

---

## 🚀 Local Development (without Docker)

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 15 running locally
- MongoDB 7 running locally

### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Start the API server
uvicorn app.main:app --reload --port 8000
```

API docs available at → **http://localhost:8000/docs**

### Frontend

```bash
cd frontend

npm install
npm run dev
```

App available at → **http://localhost:5173**

---

## 🐳 Docker (Recommended – Full Stack with One Command)

```bash
# 1. Clone / navigate to project root
cd NextGen_Founders

# 2. Copy and edit env file
cp backend/.env.example backend/.env

# 3. Place model files in backend/models/

# 4. Build and start all services
docker compose up --build

# Services started:
# • PostgreSQL  → localhost:5432
# • MongoDB     → localhost:27017
# • FastAPI API → http://localhost:8000
# • React App   → http://localhost:3000
```

To stop: `docker compose down`
To stop and delete data volumes: `docker compose down -v`

---

## 🔌 Complete API Reference

### Authentication

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/register` | `{name, email, password}` | Create account |
| POST | `/login` | `{email, password}` | Get JWT token |

### AI Predictions (JWT required)

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/predict-image` | `multipart/form-data: file` | X-ray/CT/MRI classification |
| POST | `/predict-symptom` | `{"symptoms": ["fever","cough"]}` | Disease prediction |
| POST | `/predict-lab` | `multipart/form-data: file` | Lab report classification |

### Chatbot (JWT required)

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/chatbot` | `{message, history:[]}` | Medical AI chat |

### Appointments (JWT required)

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/book-appointment` | `{doctor_name, specialty, appointment_date, appointment_time, reason?}` | Book appointment |
| GET | `/appointments` | - | Get my appointments |

---

## 🔄 Full API Flow Example

```
Frontend ImageUpload.jsx
    │
    │  FormData { file: image.jpg }
    │  Header: Authorization: Bearer <JWT>
    ▼
POST /predict-image
    │
    ├── auth_service.get_current_user() → verify JWT → load User from PostgreSQL
    ├── file_bytes = await file.read()
    ├── ml_models.predict_image(file_bytes)
    │       └── TF Keras: _image_model.predict(preprocessed_array)
    │           └── softmax scores → top class + confidence
    ├── MongoDB: ai_results.image_results.insert_one({ user_id, timestamp, ...result })
    └── Response: { prediction, confidence, all_scores, mock, filename }
    │
    ▼
ResultCard.jsx renders confidence bar + class breakdown
```

---

## 🤖 How Models Are Loaded

Loading happens **once at startup** in `backend/app/services/ml_models.py`:

```python
# image_model.h5 → TensorFlow / Keras
import tensorflow as tf
_image_model = tf.keras.models.load_model("models/image_model.h5")

# symptom_model.pkl + lab_model.pkl → scikit-learn / joblib
import joblib
_symptom_model = joblib.load("models/symptom_model.pkl")
_lab_model     = joblib.load("models/lab_model.pkl")
```

Models are stored in module-level singletons (`_image_model`, `_symptom_model`, `_lab_model`) — loaded once, reused for every request.

> **Important**: The `SYMPTOM_FEATURES` list in `ml_models.py` **must match** the feature order your `symptom_model.pkl` was trained on. Update it if needed.

---

## 🌐 Production Deployment

### Option A – Render.com (Free Tier)

1. Push `backend/` to a GitHub repo
2. New Web Service → Python → Build: `pip install -r requirements.txt` → Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Add all environment variables in Render dashboard
4. Use Render PostgreSQL and MongoDB Atlas for databases
5. Deploy `frontend/` as a Static Site → Build: `npm run build` → Publish: `dist/`

### Option B – AWS (EC2 + Docker)

```bash
# SSH into your EC2 instance
ssh -i key.pem ec2-user@<your-ec2-ip>

# Install Docker
sudo yum install docker -y
sudo service docker start
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Upload project and models
scp -i key.pem -r ./NextGen_Founders ec2-user@<ec2-ip>:~/

# Run
cd NextGen_Founders
docker-compose up --build -d
```

Open Security Group ports: 8000 (API), 3000 (frontend).

---

## ❌ Common Errors & Fixes

| Error | Cause | Fix |
|-------|-------|-----|
| `ModuleNotFoundError: tensorflow` | TF not installed | `pip install tensorflow==2.15.0` |
| `OSError: image_model.h5 not found` | Wrong model path | Move file to `backend/models/` or update `IMAGE_MODEL_PATH` in `.env` |
| `asyncpg.exceptions.ConnectionDoesNotExistError` | PostgreSQL not running | Start Postgres or check `DATABASE_URL` in `.env` |
| `401 Unauthorized` on API calls | Missing/expired JWT | Re-login to get a fresh token |
| `CORS error` in browser | Frontend URL not in ALLOWED_ORIGINS | Add your frontend URL to `ALLOWED_ORIGINS` in `.env` |
| `Cannot find module 'lucide-react'` | deps not installed | `cd frontend && npm install` |
| `invalid JSON body` on `/predict-symptom` | Wrong request format | Send `{"symptoms": ["fever","cough"]}` not a plain array |
| `413 Request Entity Too Large` | File > 10 MB | Resize image or increase `MAX_FILE_SIZE` in `predict.py` |
| `symptom_model result is wrong` | Feature order mismatch | Update `SYMPTOM_FEATURES` list in `ml_models.py` to match training order |

---

## 🏆 Hackathon Demo Checklist

- [ ] Copy model files to `backend/models/`
- [ ] Set environment variables in `backend/.env`
- [ ] `docker compose up --build`
- [ ] Register a demo account at http://localhost:3000/register
- [ ] Demo each AI feature: Image → Symptoms → Lab → Chatbot → Appointment
- [ ] Show live API docs at http://localhost:8000/docs

---

*Built with ❤️ for NextGen Founders Hackathon*
