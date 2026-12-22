"""CueLearn loopback-only speech worker."""
import io
import os
import secrets
import threading

from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from faster_whisper import WhisperModel

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
model = WhisperModel(os.environ["ASR_MODEL_DIR"], device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True)
slot = threading.Lock()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/v1/audio/transcriptions")
def transcribe(file: UploadFile = File(), language: str = Form(""),
               authorization: str = Header("")):
    if not secrets.compare_digest(authorization, "Bearer " + os.environ["ASR_TOKEN"]):
        raise HTTPException(401)
    body = file.file.read(800001)
    if not body or len(body) > 800000:
        raise HTTPException(413)
    if not slot.acquire(blocking=False):
        raise HTTPException(429)
    try:
        segments, _ = model.transcribe(io.BytesIO(body), language=language if language == "en" else None,
                                       beam_size=2, vad_filter=True, condition_on_previous_text=False)
        return {"segments": [{"start": s.start, "end": s.end, "text": s.text.strip()}
                             for s in segments if s.text.strip()]}
    finally:
        slot.release()
