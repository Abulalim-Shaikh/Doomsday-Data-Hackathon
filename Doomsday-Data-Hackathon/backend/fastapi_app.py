"""
Optional FastAPI entry point for when your team installs ML/LLM/RAG packages.
Calls the exact same `pipeline.analyzer.analyze_text` function as `server.py`.

Run later with:
    uvicorn fastapi_app:app --reload --port 8000
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from pipeline.analyzer import analyze_text
from pipeline.url_extractor import extract_text_from_url

MAX_CHARS = 10000

app = FastAPI(title="ClaimLens Backend API", version="0.1.0")

# Allow the React frontend dev server to call FastAPI during local development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    text: str


class ExtractUrlRequest(BaseModel):
    url: str


@app.get("/health")
def health_check():
    return {"status": "ok", "mode": "fastapi"}


@app.post("/extract-url")
def extract_url_endpoint(payload: ExtractUrlRequest):
    try:
        return extract_text_from_url(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/analyze")
def analyze_endpoint(payload: AnalyzeRequest):
    cleaned = payload.text.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Field 'text' must be a non-empty string.")
    if len(cleaned) > MAX_CHARS:
        raise HTTPException(status_code=400, detail=f"Passage exceeds {MAX_CHARS} characters.")
    return analyze_text(cleaned)
