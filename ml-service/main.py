import io
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Dict, List

import numpy as np
import tensorflow as tf
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError
from tensorflow.keras.applications.mobilenet_v3 import preprocess_input
from tensorflow.keras.preprocessing.image import img_to_array

# Guard against decompression bomb images
Image.MAX_IMAGE_PIXELS = 25_000_000

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("eyedoc-ml-service")

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = Path(os.getenv("MODEL_PATH", str(BASE_DIR / "model" / "trained_eye_disease_model.h5")))
if not MODEL_PATH.is_absolute():
    MODEL_PATH = BASE_DIR / MODEL_PATH

CLASS_NAMES: List[str] = ["CNV", "DME", "DRUSEN", "NORMAL"]
INPUT_SIZE = (160, 160)
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "10"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
CONFIDENCE_THRESHOLD = 0.65

SCREENING_DISCLAIMER = (
    "This AI-assisted screening output is for informational and research support only. "
    "It is not a clinically confirmed medical diagnosis. Please consult a qualified ophthalmologist."
)

# NOTE: Basic grayscale/variance heuristics below only catch clearly colorful RGB photos
# and near-uniform solid images. They do NOT reliably verify that an uploaded image is
# a genuine retinal OCT scan (e.g., other grayscale images can still pass these checks).
VALIDITY_LIMITATION_WARNING = (
    "Automated image checks only detect obvious color or blank inputs and cannot reliably "
    "confirm that an image is a genuine retinal OCT scan. Only upload valid grayscale OCT images."
)

# Parse configurable CORS origins safely (never combine wildcard "*" with credentials)
raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
ALLOWED_ORIGINS = [origin.strip() for origin in raw_origins.split(",") if origin.strip() and origin.strip() != "*"]
if not ALLOWED_ORIGINS:
    ALLOWED_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"]

model: Any = None
model_load_error: str | None = None


def load_eye_disease_model() -> None:
    global model, model_load_error
    if not MODEL_PATH.exists():
        model = None
        model_load_error = f"Model file not found at {MODEL_PATH.name}"
        logger.error("Model file not found at %s", MODEL_PATH)
        return

    try:
        logger.info("Loading Keras model from %s", MODEL_PATH)
        model = tf.keras.models.load_model(str(MODEL_PATH), compile=False)
        model_load_error = None
        logger.info("Model loaded successfully. Expected input: %s", model.input_shape)
    except Exception as exc:  # pragma: no cover - runtime safety
        model = None
        model_load_error = "Failed to load model weights."
        logger.exception("Failed to load model: %s", exc)


@asynccontextmanager
async def lifespan(_: FastAPI):
    load_eye_disease_model()
    yield


app = FastAPI(
    title="EyeDoc Retinal OCT Screening API",
    description=(
        "FastAPI inference service for EyeDoc – AI-Based Retinal Disease Detection and "
        "Online Doctor Consultation Platform. Classifies grayscale retinal OCT scans into "
        "CNV, DME, DRUSEN, or NORMAL using the preserved MobileNetV3Large model."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


def _error_response(
    status_code: int,
    status_label: str,
    error_message: str,
    prediction: str = "Invalid Image",
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={
            "status": status_label,
            "prediction": prediction,
            "confidence": 0.0,
            "probabilities": None,
            "error": error_message,
            "detail": error_message,
            "disclaimer": SCREENING_DISCLAIMER,
        },
    )


def _validate_and_decode_image(contents: bytes) -> Image.Image:
    """Safely verify and decode image bytes into an RGB PIL image."""
    with Image.open(io.BytesIO(contents)) as probe:
        probe.verify()

    with Image.open(io.BytesIO(contents)) as img:
        img.load()
        return img.convert("RGB")


@app.get("/")
async def root() -> Dict[str, Any]:
    return {
        "service": "EyeDoc ML Service",
        "status": "ok" if model is not None else "degraded",
        "endpoints": {"health": "/health", "predict": "/predict", "docs": "/docs"},
    }


@app.get("/health")
async def health() -> JSONResponse:
    is_ready = model is not None
    payload: Dict[str, Any] = {
        "status": "healthy" if is_ready else "unhealthy",
        "service": "eyedoc-ml-service",
        "model_loaded": is_ready,
        "model_name": "MobileNetV3Large",
        "classes": CLASS_NAMES,
        "input_size": list(INPUT_SIZE),
        "max_upload_mb": MAX_UPLOAD_MB,
    }
    if not is_ready and model_load_error:
        payload["error"] = model_load_error
    return JSONResponse(status_code=200 if is_ready else 503, content=payload)


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if model is None:
        return _error_response(
            status_code=503,
            status_label="service_unavailable",
            error_message="ML model is currently unavailable. Please try again later.",
            prediction="Error",
        )

    filename = (file.filename or "").strip()
    extension = Path(filename).suffix.lower()
    content_type = (file.content_type or "").lower()

    if extension and extension not in ALLOWED_EXTENSIONS:
        return _error_response(
            status_code=415,
            status_label="unsupported_media_type",
            error_message="Unsupported file format. Please upload a JPG, PNG, or WEBP grayscale OCT image.",
        )

    if content_type and content_type not in ALLOWED_CONTENT_TYPES:
        return _error_response(
            status_code=415,
            status_label="unsupported_media_type",
            error_message="Unsupported file type. Please upload a JPG, PNG, or WEBP grayscale OCT image.",
        )

    try:
        contents = await file.read(MAX_UPLOAD_BYTES + 1)
    except Exception as exc:
        logger.exception("Failed to read uploaded file: %s", exc)
        return _error_response(
            status_code=400,
            status_label="bad_request",
            error_message="Could not read the uploaded file.",
            prediction="Error",
        )

    if not contents:
        return _error_response(
            status_code=400,
            status_label="bad_request",
            error_message="Uploaded file is empty.",
        )

    if len(contents) > MAX_UPLOAD_BYTES:
        return _error_response(
            status_code=413,
            status_label="payload_too_large",
            error_message=f"Image exceeds the maximum allowed size of {MAX_UPLOAD_MB} MB.",
        )

    try:
        image = _validate_and_decode_image(contents)
    except Image.DecompressionBombError:
        return _error_response(
            status_code=400,
            status_label="invalid_image",
            error_message="Image dimensions are too large to process safely.",
        )
    except (UnidentifiedImageError, OSError, ValueError):
        return _error_response(
            status_code=400,
            status_label="invalid_image",
            error_message="The uploaded file is not a valid or readable image.",
        )

    try:
        image = image.resize(INPUT_SIZE)
        img_array = img_to_array(image)
        img_array = np.expand_dims(img_array, axis=0)

        # Heuristic 1: Reject clearly color images (OCT scans are grayscale)
        color_variance = float(np.mean(np.std(img_array[0], axis=-1)))
        if color_variance > 10.0:
            logger.info("Rejected image due to color variance: %.2f", color_variance)
            return _error_response(
                status_code=422,
                status_label="invalid_image",
                error_message="Uploaded image appears to be a color image. Please upload a grayscale retinal OCT scan.",
                prediction="Invalid Image",
            )

        # Heuristic 2: Reject blank or nearly uniform images
        overall_std = float(np.std(img_array[0]))
        if overall_std < 10.0:
            logger.info("Rejected image due to low variance: %.2f", overall_std)
            return _error_response(
                status_code=422,
                status_label="invalid_image",
                error_message="Uploaded image is too uniform or blank to be analyzed.",
                prediction="Invalid Image",
            )

        # MobileNetV3 has an internal Rescaling layer (scale=1/127.5, offset=-1),
        # so preprocess_input keeps pixel values in [0, 255].
        img_array = preprocess_input(img_array)

        raw_prediction = model.predict(img_array, verbose=0)
        probs = raw_prediction[0]
        if probs.shape[0] != len(CLASS_NAMES) or not np.all(np.isfinite(probs)):
            logger.error("Unexpected prediction output: shape=%s", raw_prediction.shape)
            return _error_response(
                status_code=500,
                status_label="error",
                error_message="Model returned an invalid prediction output.",
                prediction="Error",
            )

        result_index = int(np.argmax(probs))
        confidence = float(np.max(probs))
        predicted_class = CLASS_NAMES[result_index]
        probabilities = {
            class_name: round(float(probs[idx]), 6)
            for idx, class_name in enumerate(CLASS_NAMES)
        }

        logger.info(
            "Prediction complete: class=%s confidence=%.4f",
            predicted_class,
            confidence,
        )

        if confidence < CONFIDENCE_THRESHOLD:
            return JSONResponse(
                status_code=200,
                content={
                    "status": "uncertain",
                    "prediction": "Uncertain Prediction",
                    "top_class": predicted_class,
                    "confidence": round(confidence, 6),
                    "probabilities": probabilities,
                    "message": (
                        "Model confidence is below the screening threshold (65%). "
                        "Please upload a clearer grayscale retinal OCT scan or consult a specialist."
                    ),
                    "warnings": [VALIDITY_LIMITATION_WARNING],
                    "disclaimer": SCREENING_DISCLAIMER,
                },
            )

        return JSONResponse(
            status_code=200,
            content={
                "status": "ok",
                "prediction": predicted_class,
                "confidence": round(confidence, 6),
                "probabilities": probabilities,
                "warnings": [VALIDITY_LIMITATION_WARNING],
                "disclaimer": SCREENING_DISCLAIMER,
            },
        )
    except Exception as exc:
        logger.exception("Inference error: %s", exc)
        return _error_response(
            status_code=500,
            status_label="error",
            error_message="An internal error occurred while analyzing the image.",
            prediction="Error",
        )
