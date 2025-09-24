from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from PIL import Image
import io

app = FastAPI(title="Otolith Predictor", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or restrict in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PredictResponse(BaseModel):
    age_years: float
    age_class: int
    confidence: float
    quality: str
    notes: str | None = None

@app.get("/health")
def health():
    return {"status": "ok"}

# TODO: load your real predictor weights once here
MODEL_READY = True

@app.post("/v1/predict", response_model=PredictResponse)
async def predict(file: UploadFile = File(...)):
    if not MODEL_READY:
        raise HTTPException(status_code=503, detail="Model not ready")
    try:
        raw = await file.read()
        img = Image.open(io.BytesIO(raw)).convert("L")  # grayscale often used
        # TODO: run real predictor and compute values
        return PredictResponse(
            age_years=3.7,
            age_class=4,
            confidence=0.86,
            quality="readable",
            notes="Placeholder predictor; plug in model to replace."
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {e}")