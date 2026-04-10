"""
ML Model Service
Loads all three models once at startup (singleton pattern) and exposes
prediction helpers used by the router handlers.
"""

import base64
import io
import os
import logging
import pickle
import zipfile
import numpy as np
import joblib
import re
import tempfile
from PIL import Image

try:
    import cv2
except ImportError:
    cv2 = None

from app.config import settings

logger = logging.getLogger(__name__)

# ─── Singletons ───────────────────────────────────────────────────────────────
_image_model = None
_symptom_model = None
_lab_model = None
_brain_tumor_model = None
_ecg_model = None
_tb_model = None
_symptom_ml_model_v2 = None
_symptom_mlb_v2 = None
_lab_thyro_model = None
_lab_thyro_scaler = None
_lab_thyro_mlb = None

# Feature order for Thyrocare multilabel model
THYROCARE_FEATURE_ORDER = [
    'HEMOGLOBIN','TESTOSTERONE','IRON','HDL CHOLESTEROL','TRIGLYCERIDES',
    'TRANSFERRIN SATURATION','UIBC','TSH','VITAMIN D','VITAMIN B12','LDL',
    'CREATININE','SGOT','SGPT','HbA1c','UREA','Gender_encoded'
]

THYROCARE_EXPLANATIONS = {
    "Iron Deficiency": {
        "reason": "Low iron intake or poor absorption.",
        "solution": "Eat spinach, beetroot, jaggery, dates, red meat."
    },
    "Vitamin D Deficiency": {
        "reason": "Lack of sunlight exposure.",
        "solution": "Get sunlight, eat eggs, fish, fortified milk."
    },
    "Vitamin B12 Deficiency": {
        "reason": "Low animal product intake.",
        "solution": "Eat dairy, eggs, meat or take supplements."
    },
    "High Cholesterol": {
        "reason": "High fat diet and low physical activity.",
        "solution": "Avoid fried food, eat oats, nuts, exercise daily."
    },
    "Diabetes Risk": {
        "reason": "High sugar levels or insulin resistance.",
        "solution": "Reduce sugar intake, exercise, eat fiber-rich foods."
    }
}

# Class labels – update these to match YOUR training labels
IMAGE_CLASSES = [
    "Normal",
    "Pneumonia",
    "COVID-19",
    "Tuberculosis",
    "Lung Cancer",
]

LAB_CLASSES = [
    "Normal",
    "Anemia",
    "Diabetes",
    "Hypothyroidism",
    "Hyperthyroidism",
]

SYMPTOM_CLASSES = [
    "Common Cold",
    "Flu",
    "Dengue",
    "Malaria",
    "Typhoid",
    "COVID-19",
    "Pneumonia",
    "Diabetes",
    "Hypertension",
    "Migraine",
]

# Full list of symptom features your symptom_model was trained on.
# IMPORTANT: This must match the feature order used during training.
SYMPTOM_FEATURES = [
    "fever", "cough", "fatigue", "shortness_of_breath", "headache",
    "nausea", "vomiting", "diarrhea", "body_ache", "chills",
    "sore_throat", "runny_nose", "loss_of_taste", "loss_of_smell",
    "chest_pain", "joint_pain", "rash", "sweating", "dizziness",
    "weight_loss",
]

# ECG labels + explanations (update to match your training labels)
ECG_CLASSES = [
    "Abnormal Heartbeat",
    "Myocardial Infarction",
    "Normal ECG",
    "Post MI History",
]

ECG_EXPLANATIONS = {
    "Abnormal Heartbeat": (
        "An abnormal heartbeat (arrhythmia) occurs when the electrical signals that coordinate "
        "heartbeats do not function properly. This can cause the heart to beat too fast, too slow, "
        "or irregularly."
    ),
    "Myocardial Infarction": (
        "Myocardial Infarction (heart attack) occurs when blood flow to the heart muscle is blocked. "
        "This can damage or destroy part of the heart muscle and requires immediate medical attention."
    ),
    "Normal ECG": (
        "A normal ECG indicates that the heart's electrical activity is functioning correctly. "
        "The heart rhythm, rate, and electrical conduction appear normal."
    ),
    "Post MI History": (
        "Post Myocardial Infarction history means the patient has previously experienced a heart attack. "
        "ECG patterns may show residual changes due to previous damage to the heart muscle."
    ),
}

# TB labels (update to match your training labels/order)
TB_CLASSES = [
    "Normal",
    "Tuberculosis",
]


# ─── Loader ───────────────────────────────────────────────────────────────────
def _backend_root():
    """Path to backend package root (backend/)."""
    return os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def _resolve_model_path(configured_path: str, fallback_candidates: list[str] | None = None) -> str:
    """
    Resolve a configured model path relative to the backend root and optionally
    fall back to known-good sibling artifacts when the configured export is incomplete.
    """
    backend_root = _backend_root()
    candidates: list[str] = []

    if configured_path:
        candidates.append(configured_path)

    if fallback_candidates:
        candidates.extend(fallback_candidates)

    resolved_candidates: list[str] = []
    for candidate in candidates:
        resolved = candidate if os.path.isabs(candidate) else os.path.join(backend_root, candidate)
        if resolved not in resolved_candidates:
            resolved_candidates.append(resolved)

    for resolved in resolved_candidates:
        if not os.path.exists(resolved):
            continue

        if os.path.isdir(resolved):
            weights_path = os.path.join(resolved, "model.weights.h5")
            config_path = os.path.join(resolved, "config.json")
            if os.path.exists(config_path) and os.path.exists(weights_path):
                return resolved

            logger.warning(
                "⚠️  Skipping incomplete Keras directory %s (missing config.json or model.weights.h5)",
                resolved,
            )
            continue

        return resolved

    return resolved_candidates[0] if resolved_candidates else configured_path


def _load_tb_model_file(tb_path: str):
    """
    Load TB chest-X-ray Keras model.

    TensorFlow 2.16+ uses Keras 3, which often fails on older saved DenseNet/Sequential
    graphs with: BatchNormalization "expects 1 input(s), but it received 2 input tensors".
    The standalone `tf-keras` package uses the Keras 2 loader and usually succeeds.
    """
    last_err: Exception | None = None

    # Directory-style ".keras" (config.json + metadata.json + model.weights.h5).
    # Some TF/Keras builds treat this as "Is a directory". We can safely repack it
    # into a single .keras zip and load that.
    if os.path.isdir(tb_path):
        cfg = os.path.join(tb_path, "config.json")
        meta = os.path.join(tb_path, "metadata.json")
        weights = os.path.join(tb_path, "model.weights.h5")
        if os.path.exists(cfg) and os.path.exists(weights):
            try:
                with tempfile.NamedTemporaryFile(suffix=".keras", delete=False) as f:
                    packed_path = f.name
                try:
                    with zipfile.ZipFile(packed_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                        zf.write(cfg, arcname="config.json")
                        if os.path.exists(meta):
                            zf.write(meta, arcname="metadata.json")
                        zf.write(weights, arcname="model.weights.h5")

                    # Load the packed single-file .keras using tf.keras loader.
                    import tensorflow as tf

                    for kwargs in (
                        {"compile": False, "safe_mode": False},
                        {"compile": False},
                    ):
                        try:
                            model = tf.keras.models.load_model(packed_path, **kwargs)
                            logger.info("✅  tb_model loaded from packed .keras via tf.keras %s (src dir %s)", kwargs, tb_path)
                            return model
                        except TypeError:
                            if "safe_mode" in kwargs:
                                continue
                            raise
                finally:
                    try:
                        os.unlink(packed_path)
                    except Exception:
                        pass
            except Exception as e:
                last_err = e
                logger.warning("⚠️  tb_model directory repack+load failed: %s", e)

    # If it's a flat .keras file, we need to rewrite `batch_shape` to `batch_input_shape` 
    # to fix Keras 3 -> Keras 2 deserialization errors.
    if not os.path.isdir(tb_path) and tb_path.endswith(".keras"):
        try:
            import json
            import shutil
            with tempfile.TemporaryDirectory() as tmpdir:
                with zipfile.ZipFile(tb_path, "r") as zf:
                    zf.extractall(tmpdir)
                config_path = os.path.join(tmpdir, "config.json")
                if os.path.exists(config_path):
                    with open(config_path, "r", encoding="utf-8") as f:
                        config_data = f.read()
                    
                    # Fix InputLayer deserialization error in Keras 2
                    config_data = config_data.replace('"batch_shape":', '"batch_input_shape":')
                    
                    with open(config_path, "w", encoding="utf-8") as f:
                        f.write(config_data)
                        
                    # Repack
                    with tempfile.NamedTemporaryFile(suffix=".keras", delete=False) as tfp:
                        repacked_keras = tfp.name
                    with zipfile.ZipFile(repacked_keras, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                        for root, _, files in os.walk(tmpdir):
                            for file in files:
                                fpath = os.path.join(root, file)
                                arcname = os.path.relpath(fpath, tmpdir)
                                zf.write(fpath, arcname=arcname)
                    
                    # Redirect path to the repacked file
                    tb_path = repacked_keras
                    logger.info("🔧 Successfully patched config.json batch_shape -> batch_input_shape in TB .keras file.")
        except Exception as e:
            logger.warning("⚠️ Failed to patch .keras file: %s", e)

    try:
        import tf_keras as keras  # Keras 2 API; pairs with tensorflow>=2.16
        logger.info("🚀 Attempting to load TB model via tf_keras from %s", tb_path)
        model = keras.models.load_model(tb_path, compile=False)
        logger.info("✅ tb_model successfully loaded via tf_keras (Keras 2) from %s", tb_path)
        return model
    except ImportError as e:
        last_err = e
        logger.warning("⚠️ tf_keras not available (%s); falling back to tf.keras for TB", e)
    except Exception as e:
        last_err = e
        logger.warning("⚠️ tb_model tf_keras load failed: %s", e)

    import tensorflow as tf
    
    logger.info("🚀 Attempting to load TB model via tf.keras from %s", tb_path)
    for kwargs in (
        {"compile": False, "safe_mode": False},
        {"compile": False},
    ):
        try:
            model = tf.keras.models.load_model(tb_path, **kwargs)
            logger.info("✅ tb_model successfully loaded via tf.keras %s from %s", kwargs, tb_path)
            return model
        except TypeError:
            # Older TF: no safe_mode kwarg
            if "safe_mode" in kwargs:
                continue
            raise
        except Exception as e:
            last_err = e
            logger.warning("⚠️ tb_model tf.keras load failed with %s: %s", kwargs, e)

    try:
        model = _load_tb_model_via_manual_rebuild(tb_path)
        logger.info("✅ tb_model loaded via manual rebuild from %s", tb_path)
        return model
    except Exception as e:
        last_err = e
        logger.warning("⚠️ tb_model manual rebuild failed: %s", e)

    logger.error("❌ Could not load TB model from %s. Using mock fallback.", tb_path)
    raise RuntimeError(f"Could not load TB model from {tb_path}") from last_err


def _load_tb_model_via_manual_rebuild(tb_path: str):
    """
    Final fallback for the TB model: rebuild the architecture in code and load
    the saved weights directly. This avoids Keras 2/3 archive deserialization
    issues while still using the trained model.
    """
    import tensorflow as tf

    with tempfile.TemporaryDirectory() as tmpdir:
        weights_path = None

        if os.path.isdir(tb_path):
            candidate = os.path.join(tb_path, "model.weights.h5")
            if os.path.exists(candidate):
                weights_path = candidate
        else:
            with zipfile.ZipFile(tb_path, "r") as zf:
                zf.extract("model.weights.h5", tmpdir)
            weights_path = os.path.join(tmpdir, "model.weights.h5")

        if not weights_path or not os.path.exists(weights_path):
            raise FileNotFoundError(f"model.weights.h5 not found for TB model at {tb_path}")

        augmentation = tf.keras.Sequential(
            [
                tf.keras.layers.InputLayer(shape=(224, 224, 3), name="input_layer_2"),
                tf.keras.layers.RandomFlip(mode="horizontal", name="random_flip"),
                tf.keras.layers.RandomRotation(
                    factor=(-0.05, 0.05),
                    fill_mode="reflect",
                    fill_value=0.0,
                    interpolation="bilinear",
                    name="random_rotation",
                ),
                tf.keras.layers.RandomZoom(
                    height_factor=0.1,
                    width_factor=None,
                    fill_mode="reflect",
                    fill_value=0.0,
                    interpolation="bilinear",
                    name="random_zoom",
                ),
                tf.keras.layers.RandomTranslation(
                    height_factor=0.05,
                    width_factor=0.05,
                    fill_mode="reflect",
                    fill_value=0.0,
                    interpolation="bilinear",
                    name="random_translation",
                ),
            ],
            name="sequential",
        )

        densenet = tf.keras.applications.DenseNet121(
            include_top=False,
            weights=None,
            input_shape=(224, 224, 3),
            name="densenet121",
        )

        model = tf.keras.Sequential(
            [
                tf.keras.layers.InputLayer(shape=(224, 224, 3), name="input_layer_1"),
                augmentation,
                tf.keras.layers.Rescaling(1.0 / 255.0, name="rescaling"),
                densenet,
                tf.keras.layers.GlobalAveragePooling2D(name="global_average_pooling2d"),
                tf.keras.layers.BatchNormalization(name="batch_normalization"),
                tf.keras.layers.Dense(128, activation="relu", name="dense"),
                tf.keras.layers.Dropout(0.5, name="dropout"),
                tf.keras.layers.Dense(1, activation="sigmoid", name="dense_1"),
            ],
            name="sequential_1",
        )

        model.load_weights(weights_path)
        return model


def load_models():
    """Called once at FastAPI startup to load all models into memory."""
    global _image_model, _symptom_model, _lab_model, _brain_tumor_model, _ecg_model, _tb_model
    global _symptom_ml_model_v2, _symptom_mlb_v2
    global _lab_thyro_model, _lab_thyro_scaler, _lab_thyro_mlb

    # Brain tumor model (Keras directory format)
    brain_path = settings.BRAIN_TUMOR_MODEL_PATH
    if not os.path.isabs(brain_path):
        brain_path = os.path.join(_backend_root(), brain_path)
    if os.path.exists(brain_path):
        try:
            # Uses tf_keras first to avoid Keras 3 deserialization issues in legacy graphs.
            _brain_tumor_model = _load_tb_model_file(brain_path)
            logger.info(f"✅  brain_tumor_model loaded from {brain_path}")
        except Exception as e:
            if os.path.isdir(brain_path):
                logger.error(
                    "❌  Failed to load brain_tumor_model from directory %s. "
                    "This folder looks like Keras v3 directory format (config.json + metadata.json + model.weights.h5). "
                    "If you see 'Is a directory' errors inside Docker, export the model as a SINGLE FILE "
                    "(.keras or .h5) and point BRAIN_TUMOR_MODEL_PATH to that file instead.",
                    brain_path,
                )
            else:
                logger.error(f"❌  Failed to load brain_tumor_model: {e}")
    else:
        logger.warning(f"⚠️  brain_tumor_model not found at {brain_path} – using mock")

    # ECG model (Keras .keras file)
    ecg_path = settings.ECG_MODEL_PATH
    if not os.path.isabs(ecg_path):
        ecg_path = os.path.join(_backend_root(), ecg_path)
    if os.path.exists(ecg_path):
        try:
            # Uses tf_keras first to avoid Keras 3 deserialization issues in legacy graphs.
            _ecg_model = _load_tb_model_file(ecg_path)
            logger.info(f"✅  ecg_model loaded from {ecg_path}")
        except Exception as e:
            if os.path.isdir(ecg_path):
                logger.error(
                    "❌  Failed to load ecg_model from directory %s. "
                    "If you're using Keras v3 directory format, Docker/TensorFlow may not load it reliably. "
                    "Export the model as a single file (.keras or .h5) and set ECG_MODEL_PATH to that file.",
                    ecg_path,
                )
            else:
                logger.error(f"❌  Failed to load ecg_model: {e}")
    else:
        logger.warning(f"⚠️  ecg_model not found at {ecg_path} – using mock")

    # TB model (Keras .keras file)
    tb_path = _resolve_model_path(
        settings.TB_MODEL_PATH,
        fallback_candidates=[
            "app/models/tb_densenet121_final.keras",
            "app/models/tb_densenet121_fixed.keras",
            "app/models/tb_densenet121_final.keras.dir",
            "app/models/tb_densenet121_final1.keras",
        ],
    )
    if os.path.exists(tb_path):
        try:
            _tb_model = _load_tb_model_file(tb_path)
        except Exception as e2:
            if os.path.isdir(tb_path):
                logger.error(
                    "❌  Failed to load tb_model from directory %s. Export the model as a SINGLE FILE "
                    "(.keras or .h5) and point TB_MODEL_PATH to that file instead.",
                    tb_path,
                )
            else:
                logger.error("❌  Failed to load tb_model: %s", e2)
    else:
        logger.warning(f"⚠️  tb_model not found at {tb_path} – using mock")

    # Image model (TensorFlow / Keras)
    image_path = settings.IMAGE_MODEL_PATH
    if os.path.exists(image_path):
        try:
            import tensorflow as tf
            _image_model = tf.keras.models.load_model(image_path)
            logger.info(f"✅  image_model loaded from {image_path}")
        except Exception as e:
            logger.error(f"❌  Failed to load image_model: {e}")
    else:
        logger.warning(f"⚠️  image_model not found at {image_path} – using mock")

    # Symptom model (scikit-learn / joblib)
    symptom_path = settings.SYMPTOM_MODEL_PATH
    if os.path.exists(symptom_path):
        try:
            _symptom_model = joblib.load(symptom_path)
            logger.info(f"✅  symptom_model loaded from {symptom_path}")
        except Exception as e:
            logger.error(f"❌  Failed to load symptom_model: {e}")
    else:
        logger.warning(f"⚠️  symptom_model not found at {symptom_path} – using mock")

    # Symptom model v2 (your Flask pickles: model (2).pkl + mlb (2).pkl)
    symptom_ml_model_path = os.path.join(_backend_root(), "app", "models", "model (2).pkl")
    symptom_mlb_path = os.path.join(_backend_root(), "app", "models", "mlb (2).pkl")
    if os.path.exists(symptom_ml_model_path) and os.path.exists(symptom_mlb_path):
        try:
            with open(symptom_ml_model_path, "rb") as f:
                _symptom_ml_model_v2 = pickle.load(f)
            with open(symptom_mlb_path, "rb") as f:
                _symptom_mlb_v2 = pickle.load(f)
            logger.info("✅  symptom_ml_model_v2 + mlb loaded")
        except Exception as e:
            logger.error(f"❌  Failed to load symptom_ml_model_v2/ mlb (2): {e}")
            _symptom_ml_model_v2 = None
            _symptom_mlb_v2 = None
    else:
        logger.warning("⚠️  symptom_ml_model_v2 pickles not found under backend/app/models – using fallback")

    # ─── Lab PDF (Thyrocare) models (joblib) ──────────────────────────────
    lab_model_path = os.path.join(_backend_root(), "app", "models", "multilabel_random_forest_model_thyrocare.pkl")
    scaler_path = os.path.join(_backend_root(), "app", "models", "scaler.pkl")
    mlb_path = os.path.join(_backend_root(), "app", "models", "label_encoder_mlb_thyrocare.pkl")

    if os.path.exists(lab_model_path) and os.path.exists(scaler_path) and os.path.exists(mlb_path):
        try:
            _lab_thyro_model = joblib.load(lab_model_path)
            _lab_thyro_scaler = joblib.load(scaler_path)
            _lab_thyro_mlb = joblib.load(mlb_path)
            logger.info("✅  lab_thyrocare pipeline models loaded")
        except Exception as e:
            logger.error(f"❌  Failed to load lab_thyrocare models: {e}")
            _lab_thyro_model = None
            _lab_thyro_scaler = None
            _lab_thyro_mlb = None
    else:
        logger.warning("⚠️  lab_thyrocare models not found – lab PDF pipeline will not run")

    # Lab model (scikit-learn / joblib)
    lab_path = settings.LAB_MODEL_PATH
    if os.path.exists(lab_path):
        try:
            _lab_model = joblib.load(lab_path)
            logger.info(f"✅  lab_model loaded from {lab_path}")
        except Exception as e:
            logger.error(f"❌  Failed to load lab_model: {e}")
    else:
        logger.warning(f"⚠️  lab_model not found at {lab_path} – using mock")


# ─── Image Prediction ─────────────────────────────────────────────────────────
def _preprocess_image(file_bytes: bytes, target_size=(224, 224)) -> np.ndarray:
    """Convert raw image bytes → model-ready numpy array (batch of 1)."""
    img = Image.open(io.BytesIO(file_bytes)).convert("RGB")
    img = img.resize(target_size)
    arr = np.array(img, dtype=np.float32) / 255.0
    return np.expand_dims(arr, axis=0)


def predict_image(file_bytes: bytes) -> dict:
    if _image_model is None:
        # Mock response when model file is absent
        return {
            "prediction": "Pneumonia",
            "confidence": 0.87,
            "all_scores": {cls: round(float(np.random.rand()), 4) for cls in IMAGE_CLASSES},
            "mock": True,
        }

    arr = _preprocess_image(file_bytes)
    preds = _image_model.predict(arr)[0]           # shape: (num_classes,)
    idx = int(np.argmax(preds))
    return {
        "prediction": IMAGE_CLASSES[idx] if idx < len(IMAGE_CLASSES) else f"Class_{idx}",
        "confidence": round(float(preds[idx]), 4),
        "all_scores": {
            IMAGE_CLASSES[i] if i < len(IMAGE_CLASSES) else f"Class_{i}": round(float(p), 4)
            for i, p in enumerate(preds)
        },
        "mock": False,
    }

def predict_ecg(file_bytes: bytes) -> dict:
    """
    ECG image classification (expects an image upload, resized to 224x224 RGB).
    Returns prediction + confidence (0..1) + optional explanation.
    """
    if _ecg_model is None:
        pred = "Normal ECG"
        conf = 0.75
        return {
            "prediction": pred,
            "confidence": conf,
            "confidence_percent": round(conf * 100, 2),
            "explanation": ECG_EXPLANATIONS.get(pred),
            "all_scores": {cls: round(float(np.random.rand()), 4) for cls in ECG_CLASSES},
            "mock": True,
        }

    arr = _preprocess_image(file_bytes, target_size=(224, 224))
    preds = _ecg_model.predict(arr)[0]
    idx = int(np.argmax(preds))
    label = ECG_CLASSES[idx] if idx < len(ECG_CLASSES) else f"Class_{idx}"
    conf = float(preds[idx])
    return {
        "prediction": label,
        "confidence": round(conf, 4),
        "confidence_percent": round(conf * 100, 2),
        "explanation": ECG_EXPLANATIONS.get(label),
        "all_scores": {
            ECG_CLASSES[i] if i < len(ECG_CLASSES) else f"Class_{i}": round(float(p), 4)
            for i, p in enumerate(preds)
        },
        "mock": False,
    }

def predict_tb(file_bytes: bytes) -> dict:
    """
    TB chest X-ray classification + Grad-CAM overlay (same response shape as brain tumor).
    """
    from app.services.tb_service import predict_and_localize_from_bytes

    if _tb_model is None:
        logger.warning("⚠️ _tb_model is None. Returning mock prediction. Check model path and load logs.")
        pred = "Tuberculosis"
        conf = 0.76
        return {
            "prediction": pred,
            "confidence": conf,
            "confidence_percent": round(conf * 100, 2),
            "all_scores": {cls: round(float(np.random.rand()), 4) for cls in TB_CLASSES},
            "result_image_base64": None,
            "mock": True,
        }

    try:
        logger.info("🔍 Running predict_and_localize_from_bytes for TB model...")
        result_img, label, confidence, all_scores, bbox, raw_tb_probability = predict_and_localize_from_bytes(
            _tb_model, file_bytes
        )
        logger.info(f"✅ Prediction generated: {label} ({confidence*100:.2f}%)")
        
        # Ensure result_img base64 is generated properly
        if cv2 is None:
            logger.warning("⚠️ OpenCV is not installed, skipping TB heatmap encoding.")
            b64 = None
        elif result_img is not None:
            success, buf = cv2.imencode(".png", result_img)
            if success:
                b64 = base64.b64encode(buf.tobytes()).decode("utf-8")
                logger.info("✅ Heatmap successfully encoded to base64.")
            else:
                logger.error("❌ cv2.imencode failed to encode image.")
                b64 = None
        else:
            logger.warning("⚠️ result_img is None, cannot encode base64.")
            b64 = None

        return {
            "prediction": label,
            "confidence": round(confidence, 4),
            "confidence_percent": round(confidence * 100, 2),
            "all_scores": all_scores,
            "raw_tb_probability": (
                round(raw_tb_probability, 4) if raw_tb_probability is not None else None
            ),
            "tb_threshold": round(settings.TB_SIGMOID_THRESHOLD, 4),
            "tb_positive_label": settings.TB_POSITIVE_LABEL,
            "result_image_base64": b64,
            "bbox": list(bbox) if bbox else None,  # [x, y, w, h] in original image pixels
            "mock": False,
        }
    except Exception as e:
        logger.error(f"❌ TB inference wrapper error: {e}", exc_info=True)
        return {
            "prediction": "Error",
            "confidence": 0,
            "confidence_percent": 0.0,
            "all_scores": {},
            "result_image_base64": None,
            "error": str(e),
            "mock": False,
        }


# ─── Symptom Prediction ───────────────────────────────────────────────────────
def predict_symptoms(symptoms: list[str]) -> dict:
    """
    symptoms: list of symptom strings present in SYMPTOM_FEATURES.
    Returns predicted disease + confidence.
    """
    # Prefer your Flask-style ML model if available.
    if _symptom_ml_model_v2 is not None and _symptom_mlb_v2 is not None:
        input_symptoms = [s.strip().lower() for s in symptoms]
        input_vec = _symptom_mlb_v2.transform([input_symptoms])
        probabilities = _symptom_ml_model_v2.predict_proba(input_vec)[0]
        classes = list(getattr(_symptom_ml_model_v2, "classes_", []))

        top_indices = np.argsort(probabilities)[::-1][:2]
        top_diseases = [
            {
                "disease": classes[i] if i < len(classes) else f"Class_{i}",
                "confidence": round(float(probabilities[i]) * 100, 2),
            }
            for i in top_indices
        ]

        top1_idx = int(top_indices[0])
        all_scores = {
            classes[i] if i < len(classes) else f"Class_{i}": round(float(p), 4)
            for i, p in enumerate(probabilities)
        }

        return {
            "prediction": top_diseases[0]["disease"],
            "confidence": round(float(probabilities[top1_idx]), 4),
            "all_scores": all_scores,
            "top_predictions": top_diseases,
            "matched_symptoms": input_symptoms,
            "mock": False,
        }

    feature_vector = np.array(
        [1 if feat in symptoms else 0 for feat in SYMPTOM_FEATURES],
        dtype=np.float32,
    ).reshape(1, -1)

    if _symptom_model is None:
        matched = [s for s in symptoms if s in SYMPTOM_FEATURES]
        mock_pred = "Flu" if "fever" in symptoms else "Common Cold"
        return {
            "prediction": mock_pred,
            "confidence": 0.74,
            "matched_symptoms": matched,
            "mock": True,
        }

    pred = _symptom_model.predict(feature_vector)[0]
    proba = None
    if hasattr(_symptom_model, "predict_proba"):
        proba_arr = _symptom_model.predict_proba(feature_vector)[0]
        proba = round(float(np.max(proba_arr)), 4)

    return {
        "prediction": str(pred),
        "confidence": proba,
        "matched_symptoms": [s for s in symptoms if s in SYMPTOM_FEATURES],
        "mock": False,
    }


# ─── Lab Prediction ───────────────────────────────────────────────────────────
def predict_lab(file_bytes: bytes) -> dict:
    """
    If lab_model expects an image (scan), we preprocess it like image_model.
    If it expects tabular data, send the raw bytes as-is and adjust below.
    """
    # If Thyrocare models are available, and input is a PDF, run the PDF pipeline.
    if _lab_thyro_model is not None and file_bytes[:5] == b"%PDF-":
        return predict_lab_thyrocare_from_bytes(file_bytes)

    # Otherwise, keep the previous behavior (image-based lab model).
    if _lab_model is None:
        return {
            "prediction": "Anemia",
            "confidence": 0.81,
            "all_scores": {cls: round(float(np.random.rand()), 4) for cls in LAB_CLASSES},
            "mock": True,
        }

    try:
        arr = _preprocess_image(file_bytes)
        preds = _lab_model.predict(arr)[0]
        idx = int(np.argmax(preds))
        return {
            "prediction": LAB_CLASSES[idx] if idx < len(LAB_CLASSES) else f"Class_{idx}",
            "confidence": round(float(preds[idx]), 4),
            "all_scores": {
                LAB_CLASSES[i] if i < len(LAB_CLASSES) else f"Class_{i}": round(float(p), 4)
                for i, p in enumerate(preds)
            },
            "mock": False,
        }
    except Exception as e:
        logger.error(f"Lab model inference error: {e}")
        return {"prediction": "Error", "confidence": 0, "error": str(e), "mock": False}


def _extract_text_from_pdf_bytes(file_bytes: bytes) -> str:
    """Extract text from a PDF byte-string using pdfplumber."""
    import pdfplumber

    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as f:
        f.write(file_bytes)
        tmp_path = f.name

    try:
        text_parts: list[str] = []
        with pdfplumber.open(tmp_path) as pdf:
            for page in pdf.pages:
                t = page.extract_text() or ""
                if t:
                    text_parts.append(t)
        return "\n".join(text_parts).strip()
    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass


def _find_number(pattern: str, text: str) -> float:
    m = re.search(pattern, text, flags=re.IGNORECASE)
    if not m:
        return 0.0
    try:
        return float(m.group(1))
    except Exception:
        return 0.0


def _get_gender(text: str) -> float:
    if re.search(r"\b(MALE|Male|M)\b", text, flags=re.IGNORECASE):
        return 1.0
    return 0.0


def _extract_all_thyrocare(text: str) -> dict[str, float]:
    return {
        "HEMOGLOBIN": _find_number(r'HEMOGLOBIN.*?(\d+\.\d+)', text),
        "TESTOSTERONE": _find_number(r'TESTOSTERONE.*?(\d+\.\d+)', text),
        "IRON": _find_number(r'IRON.*?(\d+\.\d+)', text),
        "HDL CHOLESTEROL": _find_number(r'HDL CHOLESTEROL.*?(\d+)', text),
        "TRIGLYCERIDES": _find_number(r'TRIGLYCERIDES.*?(\d+)', text),
        "TRANSFERRIN SATURATION": _find_number(r'TRANSFERRIN.*?(\d+\.\d+)', text),
        "UIBC": _find_number(r'UIBC.*?(\d+\.\d+)', text),
        "TSH": _find_number(r'TSH.*?(\d+\.\d+)', text),
        "VITAMIN D": _find_number(r'25-OH VITAMIN D.*?(\d+\.\d+)', text),
        "VITAMIN B12": _find_number(r'VITAMIN B-12.*?(\d+)', text),
        "LDL": _find_number(r'LDL CHOLESTEROL.*?(\d+)', text),
        "CREATININE": _find_number(r'CREATININE.*?(\d+\.\d+)', text),
        "SGOT": _find_number(r'SGOT.*?(\d+\.\d+)', text),
        "SGPT": _find_number(r'SGPT.*?(\d+\.\d+)', text),
        "HbA1c": _find_number(r'HbA1c.*?(\d+\.\d+)', text),
        "UREA": _find_number(r'UREA.*?(\d+\.\d+)', text),
        "Gender_encoded": _get_gender(text),
    }


def _fix_data_thyrocare(data: dict[str, float]) -> dict[str, float]:
    for key in data:
        if data[key] is None:
            data[key] = 0.0

    if data.get("TESTOSTERONE", 0.0) == 0.0:
        if data.get("Gender_encoded", 0.0) == 1.0:
            data["TESTOSTERONE"] = 500.0
        else:
            data["TESTOSTERONE"] = 30.0
    return data


def predict_lab_thyrocare_from_bytes(file_bytes: bytes) -> dict:
    """Run Thyrocare multilabel prediction from uploaded PDF."""
    if _lab_thyro_model is None or _lab_thyro_scaler is None or _lab_thyro_mlb is None:
        return {
            "prediction": "Lab Analysis",
            "confidence": 0,
            "mock": True,
            "error": "Lab Thyrocare models not loaded",
        }

    try:
        text = _extract_text_from_pdf_bytes(file_bytes)
        extracted = _extract_all_thyrocare(text)
        extracted = _fix_data_thyrocare(extracted)

        model_input = np.array([[extracted.get(f, 0.0) for f in THYROCARE_FEATURE_ORDER]], dtype=np.float32)
        scaled = _lab_thyro_scaler.transform(model_input)

        pred = _lab_thyro_model.predict(scaled)
        labels = _lab_thyro_mlb.inverse_transform(pred)

        # labels[0] is the list of predicted label strings for the first sample
        predicted_labels = list(labels[0]) if labels else []

        results: list[dict] = []
        for label in predicted_labels:
            if label in THYROCARE_EXPLANATIONS:
                results.append({
                    "condition": label,
                    "reason": THYROCARE_EXPLANATIONS[label]["reason"],
                    "solution": THYROCARE_EXPLANATIONS[label]["solution"],
                })
            else:
                results.append({
                    "condition": label,
                    "reason": "General health imbalance detected.",
                    "solution": "Maintain a balanced diet and consult a doctor.",
                })

        top_condition = results[0]["condition"] if results else "No Condition Detected"
        explanation = ""
        if results:
            # Keep it short for ResultCard; full list is also returned.
            explanation = f"{results[0]['reason']} Solution: {results[0]['solution']}"

        return {
            "prediction": top_condition,
            "confidence": None,
            "explanation": explanation,
            "extracted_values": extracted,
            "results": results,
            "mock": False,
        }
    except Exception as e:
        logger.error(f"Thyrocare lab inference error: {e}")
        return {"prediction": "Error", "confidence": 0, "error": str(e), "mock": False}


# ─── Brain Tumor (Grad-CAM) ───────────────────────────────────────────────────
def predict_brain_tumor(file_bytes: bytes) -> dict:
    """
    Brain tumor MRI classification + localization (Grad-CAM).
    Returns prediction, confidence, all_scores, and result_image_base64 (BGR image with bbox).
    """
    from app.services.brain_tumor_service import predict_and_localize_from_bytes

    if _brain_tumor_model is None:
        return {
            "prediction": "notumor",
            "confidence": 0.0,
            "all_scores": {"glioma": 0.25, "meningioma": 0.25, "notumor": 0.25, "pituitary": 0.25},
            "result_image_base64": None,
            "mock": True,
        }

    try:
        result_img, label, confidence, all_scores = predict_and_localize_from_bytes(
            _brain_tumor_model, file_bytes
        )
        if cv2 is None:
            raise RuntimeError("OpenCV is not installed, cannot encode Grad-CAM image")
        _, buf = cv2.imencode(".png", result_img)
        b64 = base64.b64encode(buf.tobytes()).decode("utf-8")
        return {
            "prediction": label,
            "confidence": round(confidence, 4),
            "all_scores": all_scores,
            "result_image_base64": b64,
            "mock": False,
        }
    except Exception as e:
        logger.error(f"Brain tumor inference error: {e}")
        return {
            "prediction": "Error",
            "confidence": 0,
            "all_scores": {},
            "result_image_base64": None,
            "error": str(e),
            "mock": False,
        }
