import logging
from fastapi import APIRouter, UploadFile, File, HTTPException, Body, Form
from typing import List, Optional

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


# ─── COMMON VALIDATION ─────────────────────────────────────────
async def validate_file(file: UploadFile):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported image type")

    file_bytes = await file.read()

    if not file_bytes:
        raise HTTPException(status_code=400, detail="Empty file")

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 10 MB)")

    return file_bytes


# ─── POST /predict-image ──────────────────────────────────────
@router.post("/predict-image")
async def predict_image_endpoint(file: UploadFile = File(...)):
    try:
        file_bytes = await validate_file(file)

        result = predict_image(file_bytes)
        result["type"] = "image_classification"
        result["filename"] = file.filename

        return result

    except Exception as e:
        logger.exception("predict-image failed")
        raise HTTPException(status_code=500, detail=str(e))


# ─── POST /predict-symptom ────────────────────────────────────
@router.post("/predict-symptom")
async def predict_symptom_endpoint(symptoms: List[str] = Body(..., embed=True)):
    if not symptoms:
        raise HTTPException(status_code=400, detail="At least one symptom is required")

    try:
        result = predict_symptoms(symptoms)
        result["type"] = "symptom_prediction"
        return result

    except Exception as e:
        logger.exception("predict-symptom failed")
        raise HTTPException(status_code=500, detail=str(e))


# ─── POST /predict-lab ────────────────────────────────────────
@router.post("/predict-lab")
async def predict_lab_endpoint(
    file: UploadFile = File(...),
    prompt: Optional[str] = Form(None),
    report_type: Optional[str] = Form(None),
):
    try:
        allowed = ALLOWED_IMAGE_TYPES | {"application/pdf"}

        if file.content_type not in allowed:
            raise HTTPException(status_code=400, detail="Unsupported file type")

        file_bytes = await file.read()

        if not file_bytes:
            raise HTTPException(status_code=400, detail="Empty file")

        if len(file_bytes) > MAX_FILE_SIZE:
            raise HTTPException(status_code=413, detail="File too large")

        result = predict_lab(file_bytes)
        result["type"] = "lab_classification"
        result["filename"] = file.filename

        if prompt:
            result["prompt"] = prompt
        if report_type:
            result["report_type"] = report_type

        return result

    except Exception as e:
        logger.exception("predict-lab failed")
        raise HTTPException(status_code=500, detail=str(e))


# ─── POST /predict-brain-tumor ────────────────────────────────
@router.post("/predict-brain-tumor")
async def predict_brain_tumor_endpoint(file: UploadFile = File(...)):
    try:
        file_bytes = await validate_file(file)

        result = predict_brain_tumor(file_bytes)
        result["type"] = "brain_tumor"
        result["filename"] = file.filename

        return result

    except Exception as e:
        logger.exception("predict-brain-tumor failed")
        raise HTTPException(status_code=500, detail=str(e))


# ─── POST /predict-ecg ────────────────────────────────────────
@router.post("/predict-ecg")
async def predict_ecg_endpoint(file: UploadFile = File(...)):
    try:
        file_bytes = await validate_file(file)

        result = predict_ecg(file_bytes)
        result["type"] = "ecg"
        result["filename"] = file.filename

        return result

    except Exception as e:
        logger.exception("predict-ecg failed")
        raise HTTPException(status_code=500, detail=str(e))


# ─── POST /predict-tb ─────────────────────────────────────────
@router.post("/predict-tb")
async def predict_tb_endpoint(file: UploadFile = File(...)):
    try:
        file_bytes = await validate_file(file)

        result = predict_tb(file_bytes)

        # 🔥 IMPORTANT: ensure dict
        if not isinstance(result, dict):
            raise ValueError("predict_tb must return a dictionary")

        result["type"] = "tb"
        result["filename"] = file.filename

        return result

    except Exception as e:
        logger.exception("predict-tb failed")
        raise HTTPException(status_code=500, detail=str(e))