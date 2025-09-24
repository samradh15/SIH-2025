from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Tuple
from PIL import Image
import io
import numpy as np
import os

app = FastAPI(title="Otolith Detector", version="1.0.0")

# CORS (allow your Next.js origin)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or set to your domain in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class BBox(BaseModel):
    label: str
    bbox: Tuple[float, float, float, float]  # x,y,w,h in pixels
    confidence: float

class DetectResponse(BaseModel):
    detections: List[BBox]
    image_size: Tuple[int, int]  # width, height

@app.get("/health")
def health():
    return {"status": "ok"}

# TODO: load your real model once here (GPU/CPU)
MODEL_READY = True

@app.post("/v1/detect", response_model=DetectResponse)
async def detect(file: UploadFile = File(...)):
    if not MODEL_READY:
        raise HTTPException(status_code=503, detail="Model not ready")
    try:
        raw = await file.read()
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        w, h = img.size

        # TODO: run real detection here and fill detections list.
        # Placeholder heuristic: returns a single centered bbox (50% size)
        cx, cy = w / 2, h / 2
        bw, bh = w * 0.5, h * 0.5
        x, y = cx - bw / 2, cy - bh / 2

        detections = [BBox(label="otolith", bbox=(x, y, bw, bh), confidence=0.72)]
        return DetectResponse(detections=detections, image_size=(w, h))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {e}")