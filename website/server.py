"""Mental Health Buddy website. Run: python -m uvicorn website.server:app --port 8000"""
from pathlib import Path
from datetime import datetime, timezone
import io
import json
import secrets
import sqlite3
import threading
from contextlib import contextmanager

from fastapi import FastAPI, File, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from pydantic import field_validator
from website import features
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
DB = ROOT / "buddy.sqlite3"
app = FastAPI(title="Mental Health Buddy", version="1.0.0")
LABELS = ["Angry", "Disgust", "Fear", "Happy", "Neutral", "Sad", "Surprise"]
MOODS = {"great", "good", "okay", "low", "rough"}
model = None
model_lock = threading.Lock()
schema_lock = threading.Lock()


@contextmanager
def connect():
    connection = sqlite3.connect(DB, timeout=15)
    connection.row_factory = sqlite3.Row
    with schema_lock:
        connection.execute("CREATE TABLE IF NOT EXISTS entries (id INTEGER PRIMARY KEY, owner TEXT NOT NULL, created_at TEXT NOT NULL, mood TEXT NOT NULL, energy INTEGER, journal TEXT, gratitude TEXT, habits TEXT NOT NULL)")
        features.ensure_schema(connection)
        connection.commit()
    try:
        with connection:
            yield connection
    finally:
        connection.close()


@app.middleware("http")
async def session(request: Request, call_next):
    token = request.cookies.get("buddy_session", "")
    fresh = len(token) != 64 or any(c not in "0123456789abcdef" for c in token)
    request.state.owner = secrets.token_hex(32) if fresh else token
    guest_token = request.state.owner
    auth = request.cookies.get("buddy_auth")
    if auth:
        with connect() as db:
            request.state.owner = features.session_owner(db, auth) or request.state.owner
    response = await call_next(request)
    if fresh:
        # Do not recreate cookies intentionally removed by logout or data deletion.
        cleared = any(b"buddy_session=" in value and b"Max-Age=0" in value for key,value in response.raw_headers if key == b"set-cookie")
        if not cleared:
            response.set_cookie("buddy_session", guest_token, httponly=True, samesite="strict", secure=request.url.scheme == "https", max_age=31536000)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "same-origin"
    response.headers["Cache-Control"] = "no-store" if request.url.path.startswith("/api") else "no-cache"
    return response


def check_origin(request):
    origin = request.headers.get("origin")
    if origin and origin.rstrip("/") != str(request.base_url).rstrip("/"):
        raise HTTPException(403, "Cross-origin changes are not allowed.")


class Entry(BaseModel):
    mood: str
    energy: int = Field(ge=1, le=5)
    journal: str = Field(default="", max_length=5000)
    gratitude: str = Field(default="", max_length=500)
    habits: list[str] = Field(default_factory=list, max_length=4)
    tags: list[str] = Field(default_factory=list, max_length=10)
    sleep_hours: float | None = Field(default=None, ge=0, le=24)
    stress: int | None = Field(default=None, ge=1, le=5)
    context_answers: dict[str, str] = Field(default_factory=dict)

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, tags):
        if any(not t.strip() or len(t.strip()) > 40 for t in tags):
            raise ValueError("Use up to ten short context tags.")
        return list(dict.fromkeys(t.strip().lower() for t in tags))

    @field_validator("context_answers")
    @classmethod
    def valid_answers(cls, answers):
        if len(answers)>10 or any(len(k)>50 or len(v)>500 for k,v in answers.items()):
            raise ValueError("Keep check-in answers short.")
        return answers


@app.get("/api/health")
def health():
    import importlib.util
    available = all(importlib.util.find_spec(m) for m in ["tensorflow", "cv2", "numpy"])
    return {"status": "ok", "analysis_available": bool(available and (ROOT.parent / "models/emotion_model.h5").exists())}


@app.get("/api/entries")
def entries(request: Request, q: str = "", tag: str = "", start: str = "", end: str = ""):
    with connect() as db:
        zone = ZoneInfo(features.preferences(db,request.state.owner)["timezone"])
        a, b = features.parse_range(start, end, zone)
        records = features.owned_entries(db,request.state.owner,a,b)
    import re
    stopwords = {"when","did","i","feel","felt","about","my","the","a","and","was","me","find","entries"}
    terms = [x for x in re.findall(r"\w+",q.lower()) if x not in stopwords]
    synonyms = {"exams": ["exam","test","study"], "exam":["exam","test","study"], "stressed":["stress","overwhelm"], "stress":["stress","overwhelm"], "sleep":["sleep","tired","rest"]}
    def matches(record):
        text = " ".join([record["journal"],record["gratitude"]," ".join(record["tags"]), " ".join(record["context_answers"].values())]).lower()
        return (not tag or tag.lower() in record["tags"]) and all(any(word in text for word in synonyms.get(term,[term])) for term in terms)
    return [r for r in records if matches(r)]


@app.post("/api/entries", status_code=201)
def save_entry(entry: Entry, request: Request):
    check_origin(request)
    if entry.mood not in MOODS or not set(entry.habits).issubset({"water", "movement", "rest", "connection"}):
        raise HTTPException(422, "Choose a valid mood and daily habits.")
    with connect() as db:
        cursor = db.execute("INSERT INTO entries (owner,created_at,mood,energy,journal,gratitude,habits,tags,sleep_hours,stress,context_answers) VALUES (?,?,?,?,?,?,?,?,?,?,?)", (request.state.owner, datetime.now(timezone.utc).isoformat(), entry.mood, entry.energy, entry.journal.strip(), entry.gratitude.strip(), json.dumps(entry.habits),json.dumps(entry.tags),entry.sleep_hours,entry.stress,json.dumps(entry.context_answers)))
    return {"id": cursor.lastrowid, "saved": True}


@app.put("/api/entries/{entry_id}")
def edit_entry(entry_id: int, entry: Entry, request: Request):
    check_origin(request)
    if entry.mood not in MOODS or not set(entry.habits).issubset({"water", "movement", "rest", "connection"}):
        raise HTTPException(422,"Choose a valid mood and daily habits.")
    with connect() as db:
        cursor = db.execute("UPDATE entries SET mood=?,energy=?,journal=?,gratitude=?,habits=?,tags=?,sleep_hours=?,stress=?,context_answers=?,updated_at=? WHERE id=? AND owner=?",(entry.mood,entry.energy,entry.journal.strip(),entry.gratitude.strip(),json.dumps(entry.habits),json.dumps(entry.tags),entry.sleep_hours,entry.stress,json.dumps(entry.context_answers),features.now_iso(),entry_id,request.state.owner))
        if not cursor.rowcount:
            raise HTTPException(404,"Entry not found.")
        db.execute("DELETE FROM weekly_reports WHERE owner=?",(request.state.owner,))
    return {"saved":True,"id":entry_id}


@app.delete("/api/entries/{entry_id}", status_code=204)
def delete_entry(entry_id: int, request: Request):
    check_origin(request)
    with connect() as db:
        cursor = db.execute("DELETE FROM entries WHERE id=? AND owner=?", (entry_id, request.state.owner))
        if not cursor.rowcount:
            raise HTTPException(404, "Entry not found.")
        db.execute("DELETE FROM weekly_reports WHERE owner=?",(request.state.owner,))
    return Response(status_code=204)


@app.post("/api/analyze")
async def analyze(request: Request, image: UploadFile = File(...)):
    check_origin(request)
    content = await image.read(8 * 1024 * 1024 + 1)
    if len(content) > 8 * 1024 * 1024:
        raise HTTPException(413, "Choose an image smaller than 8 MB.")
    try:
        from PIL import Image, ImageOps, UnidentifiedImageError
        with Image.open(io.BytesIO(content)) as original:
            if original.width * original.height > 16000000:
                raise HTTPException(413, "Image exceeds the 16 megapixel limit.")
            rgb = ImageOps.exif_transpose(original).convert("RGB")
            rgb.thumbnail((1280, 1280))
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(422, "This file could not be read as an image.")
    try:
        import cv2
        import numpy as np
        from tensorflow.keras.models import load_model
    except ImportError:
        raise HTTPException(503, "Camera analysis needs the optional TensorFlow environment. You can still check in and journal.")
    global model
    with model_lock:
        if model is None:
            try:
                model = load_model(ROOT.parent / "models/emotion_model.h5", compile=False)
            except Exception:
                raise HTTPException(503, "The expression model could not be loaded. Your journal is still available.")
        gray = cv2.cvtColor(np.asarray(rgb), cv2.COLOR_RGB2GRAY)
        detector = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
        faces = detector.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(40, 40))
        if len(faces) == 0:
            return {"face_count": 0, "message": "No face found. Try brighter light and face the camera."}
        if len(faces) > 1:
            return {"face_count": len(faces), "message": "Please use a photo with just you in it."}
        x, y, w, h = faces[0]
        face = cv2.resize(gray[y:y+h, x:x+w], (48, 48)).astype("float32") / 255
        prediction = model.predict(face.reshape(1, 48, 48, 1), verbose=0)[0]
    return {"face_count": 1, "expression": LABELS[int(np.argmax(prediction))], "probabilities": {label: round(float(p)*100, 2) for label, p in zip(LABELS, prediction)}, "message": "An expression estimate, not a measure of how you feel. Your own check-in matters most."}


features.install(app, connect, check_origin)
from website import experience
experience.install(app, check_origin)

app.mount("/assets", StaticFiles(directory=ROOT / "dist/assets"), name="assets")


@app.get("/")
def index():
    return FileResponse(ROOT / "dist/index.html")

