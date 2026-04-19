import logging
from contextlib import asynccontextmanager
import os
import tempfile

from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware

from app.report_parser import extract_text, parse_report, compare_reports

from app.config import settings
from app.database import init_db, connect_mongo, close_mongo
from app.services.ml_models import load_models
from app.routers import auth, predict, chatbot, appointment, translation, doctor, review, availability

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ─── Lifespan ────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 Starting MedicalAI Platform...")

    try:
        await init_db()
        logger.info("✅ PostgreSQL ready")
    except Exception as e:
        logger.warning(f"⚠️ PostgreSQL issue: {e}")

    try:
        await connect_mongo()
        logger.info("✅ MongoDB connected")
    except Exception as e:
        logger.warning(f"⚠️ Mongo issue: {e}")

    load_models()
    logger.info("✅ ML models loaded")

    yield

    try:
        await close_mongo()
    except Exception:
        pass

    logger.info("👋 Shutdown complete")


# ─── App ─────────────────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

# ─── CORS ────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ─────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(predict.router)
app.include_router(chatbot.router)
app.include_router(appointment.router)
app.include_router(translation.router)
app.include_router(doctor.router)
app.include_router(review.router)
app.include_router(availability.router)


# ─── Health ──────────────────────────────────────────────────────────────────
@app.get("/")
async def health_check():
    return {"status": "ok"}


# ─── 🔥 FIXED COMPARE REPORTS API ────────────────────────────────────────────
@app.post("/api/compare-reports")
async def compare_reports_route(
    report1: UploadFile = File(...),
    report2: UploadFile = File(...)
):
    tmp1 = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf")
    tmp2 = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf")

    try:
        # Save files
        with open(tmp1.name, "wb") as f:
            f.write(await report1.read())

        with open(tmp2.name, "wb") as f:
            f.write(await report2.read())

        # Process reports
        text1 = extract_text(tmp1.name)
        text2 = extract_text(tmp2.name)

        data1 = parse_report(text1)
        data2 = parse_report(text2)

        result = compare_reports(data1, data2)
        # result["charts"] = generate_all_charts(result)

        return result  # ✅ No jsonify

    except Exception as e:
        return {"error": str(e)}

    finally:
        os.unlink(tmp1.name)
        os.unlink(tmp2.name)