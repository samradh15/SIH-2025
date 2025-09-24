import io
import os
from typing import Optional, Dict, Any

from flask import Flask, jsonify, request
from PIL import Image, ImageOps

# --- Model adapter (you'll wire in your real Loader here) ---
try:
    from model import DetectorModel  # see model.py below
except Exception as e:
    DetectorModel = None  # fallback: will use stub

PORT = int(os.environ.get("DETECTOR_PORT", "5001"))
MODEL_PATH = os.environ.get("DETECTOR_MODEL_PATH")  # optional

app = Flask(__name__)

# load model once on boot
_model = None
if DetectorModel:
    try:
        _model = DetectorModel(model_path=MODEL_PATH)
        print("[detector] model loaded")
    except Exception as e:
        print(f"[detector] model load failed, using stub: {e}")

def _open_image_from_request() -> Image.Image:
    """
    Accepts either multipart 'file' OR JSON { imageUrl }.
    Returns a Pillow Image in RGB.
    """
    if request.files.get("file"):
        img = Image.open(request.files["file"].stream).convert("RGB")
        return img

    data = request.get_json(silent=True) or {}
    url = data.get("imageUrl")
    if url:
        # simple, safe fetch without external deps
        import urllib.request
        with urllib.request.urlopen(url, timeout=10) as resp:
            raw = resp.read()
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        return img

    raise ValueError("No image provided. Send multipart form-data 'file' or JSON { imageUrl }.")

@app.get("/health")
def health():
    return jsonify({"ok": True})

@app.post("/api/analyze")
def analyze():
    """
    Returns otolith-like detections.
    Response shape:
    {
      "detections": [
        {"label": "otolith", "bbox": [x,y,w,h], "confidence": 0.93}
      ],
      "meta": {"width": W, "height": H}
    }
    """
    try:
        img = _open_image_from_request()
        w, h = img.size

        if _model is not None:
            preds = _model.detect(img)  # -> list of {label, bbox[x,y,w,h], confidence}
        else:
            # -------- STUB: simple “center box” for UI plumbing ----------
            cx, cy = w // 2, h // 2
            box_w, box_h = int(w * 0.35), int(h * 0.35)
            preds = [{
                "label": "otolith",
                "bbox": [cx - box_w//2, cy - box_h//2, box_w, box_h],
                "confidence": 0.5
            }]

        return jsonify({"detections": preds, "meta": {"width": w, "height": h}})
    except Exception as e:
        return jsonify({"error": str(e)}), 400

if __name__ == "__main__":
    # Run with: python app.py
    app.run(host="0.0.0.0", port=PORT, debug=True)