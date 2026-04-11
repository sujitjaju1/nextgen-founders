import datetime
import logging
from fastapi import APIRouter, UploadFile, File, HTTPException, Body
from typing import List, Optional
from fastapi import Form

from app.services.ml_models import (
    predict_image,
    predict_symptoms,
    predict_lab,
    predict_brain_tumor,
    predict_ecg,
    predict_tb,
)

router = APIRouter(tags=["Predictions"])
logger = logging.getLogger(__name__)

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/bmp"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


# ─── POST /predict-image ──────────────────────────────────────────────────────
@router.post("/predict-image")
async def predict_image_endpoint(
    file: UploadFile = File(...),
):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported image type. Use JPEG/PNG.")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 10 MB)")

    result = predict_image(file_bytes)
    result["type"] = "image_classification"
    result["filename"] = file.filename
    return result


# ─── POST /predict-symptom ────────────────────────────────────────────────────
@router.post("/predict-symptom")
async def predict_symptom_endpoint(
    symptoms: List[str] = Body(..., embed=True),
):
    if not symptoms:
        raise HTTPException(status_code=400, detail="At least one symptom is required")

    result = predict_symptoms(symptoms)
    result["type"] = "symptom_prediction"
    return result


# ─── POST /predict-lab ────────────────────────────────────────────────────────
@router.post("/predict-lab")
async def predict_lab_endpoint(
    file: UploadFile = File(...),
    prompt: Optional[str] = Form(None),
    report_type: Optional[str] = Form(None),
):
    allowed = ALLOWED_IMAGE_TYPES | {"application/pdf"}

    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Unsupported file type. Use JPEG/PNG/PDF.")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 10 MB)")

    result = predict_lab(file_bytes)
    result["type"] = "lab_classification"
    result["filename"] = file.filename

    if prompt:
        result["prompt"] = prompt
    if report_type:
        result["report_type"] = report_type

    return result


# ─── POST /predict-brain-tumor ────────────────────────────────────────────────
@router.post("/predict-brain-tumor")
async def predict_brain_tumor_endpoint(
    file: UploadFile = File(...),
):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported image type. Use JPEG/PNG.")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 10 MB)")

    result = predict_brain_tumor(file_bytes)
    result["type"] = "brain_tumor"
    result["filename"] = file.filename

    return result


# ─── POST /predict-ecg ────────────────────────────────────────────────────────
@router.post("/predict-ecg")
async def predict_ecg_endpoint(
    file: UploadFile = File(...),
):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported image type. Use JPEG/PNG.")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 10 MB)")

    result = predict_ecg(file_bytes)
    result["type"] = "ecg"
    result["filename"] = file.filename

    return result


# ─── POST /predict-tb ─────────────────────────────────────────────────────────
@router.post("/predict-tb")
async def predict_tb_endpoint(
    file: UploadFile = File(...),
):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported image type. Use JPEG/PNG.")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 10 MB)")

    result = predict_tb(file_bytes)
    result["type"] = "tb"
    result["filename"] = file.filename

    return result