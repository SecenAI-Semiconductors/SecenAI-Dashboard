"""SecenAI crop test service.

Run:    py app.py          (binds 127.0.0.1 unless ML_HOST is set)

POST /predict   multipart form: image=<file>, type=disease|nutrient
                header X-ML-Token must equal ML_SERVICE_TOKEN
GET  /health

Model code, weights and class labels come from predict.py (MODELS, load_model).
Image size and normalization are still unconfirmed guesses. The defaults below
match predict.py exactly; override them with environment variables:

  ML_SERVICE_TOKEN                          required; /predict returns 503 without it
  CHILLI_IMAGE_SIZE / NUTRIENT_IMAGE_SIZE   e.g. 224
  CHILLI_NORMALIZE / NUTRIENT_NORMALIZE     "none" or "m1,m2,m3;s1,s2,s3"
  MAX_UPLOAD_MB                             default 5
  ML_HOST                                   default 127.0.0.1 (0.0.0.0 in Docker)
  ML_PORT                                   default 8000

Note: the chilli model is built on vit_base_patch32_224, which only accepts 224x224.
"""
import io
import os
import secrets
from contextlib import asynccontextmanager

import torch
import torchvision.transforms as T
import uvicorn
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from predict import MODELS, load_model

HOST = os.getenv("ML_HOST", "127.0.0.1")
PORT = int(os.getenv("ML_PORT", "8000"))
SERVICE_TOKEN = os.getenv("ML_SERVICE_TOKEN", "").strip()
MAX_UPLOAD_BYTES = int(float(os.getenv("MAX_UPLOAD_MB", "5")) * 1024 * 1024)

# API type -> predict.py model key
TYPES = {"disease": "chilli", "nutrient": "nutrient"}

ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def _image_size(key):
    return int(os.getenv(f"{key.upper()}_IMAGE_SIZE", "224"))


def _normalize(key):
    raw = os.getenv(f"{key.upper()}_NORMALIZE")
    if raw is None:
        return MODELS[key]["normalize"]
    if raw.strip().lower() == "none":
        return None
    mean, std = (
        [float(v) for v in part.split(",")] for part in raw.split(";")
    )
    return (mean, std)


def _build_transform(key):
    size = _image_size(key)
    steps = [T.Resize((size, size)), T.ToTensor()]
    norm = _normalize(key)
    if norm:
        steps.append(T.Normalize(*norm))
    return T.Compose(steps), size, norm


LOADED = {}


@asynccontextmanager
async def lifespan(_app):
    for api_type, key in TYPES.items():
        transform, size, norm = _build_transform(key)
        LOADED[api_type] = {
            "model": load_model(MODELS[key]),
            "transform": transform,
            "labels": MODELS[key]["labels"],
        }
        print(f"Loaded {api_type} model ({key}): size={size} normalize={norm}")
    yield
    LOADED.clear()


app = FastAPI(title="SecenAI Crop Test", lifespan=lifespan)


@app.get("/health")
def health():
    return {"status": "ok", "models": sorted(LOADED)}


def require_token(x_ml_token: str = Header(default="")):
    if not SERVICE_TOKEN:
        raise HTTPException(503, "ML_SERVICE_TOKEN is not set on the ML service")
    # Compare bytes: compare_digest rejects non-ASCII strings
    if not secrets.compare_digest(x_ml_token.encode(), SERVICE_TOKEN.encode()):
        raise HTTPException(401, "Invalid or missing service token")


@app.post("/predict", dependencies=[Depends(require_token)])
def predict(image: UploadFile = File(...), type: str = Form(...)):
    api_type = type.strip().lower()
    if api_type not in TYPES:
        raise HTTPException(400, 'type must be "disease" or "nutrient"')

    if image.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(415, "Only JPEG, PNG or WEBP images are allowed")

    data = image.file.read(MAX_UPLOAD_BYTES + 1)
    if not data:
        raise HTTPException(400, "Image file is empty")
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"Image is larger than {MAX_UPLOAD_BYTES // (1024 * 1024)} MB")

    # Check the real file contents, not just the declared content type
    try:
        pil = Image.open(io.BytesIO(data))
        if pil.format not in ALLOWED_FORMATS:
            raise HTTPException(415, "Only JPEG, PNG or WEBP images are allowed")
        pil = ImageOps.exif_transpose(pil).convert("RGB")
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(400, "File is not a readable image")

    entry = LOADED[api_type]
    batch = entry["transform"](pil).unsqueeze(0)
    with torch.no_grad():
        probs = entry["model"](batch).softmax(dim=1)[0].tolist()

    labels = entry["labels"]
    best = max(range(len(probs)), key=probs.__getitem__)
    return {
        "type": api_type,
        "prediction": labels[best],
        "confidence": round(probs[best], 3),
        "all_scores": {n: round(p, 3) for n, p in zip(labels, probs)},
    }


if __name__ == "__main__":
    uvicorn.run(app, host=HOST, port=PORT)
