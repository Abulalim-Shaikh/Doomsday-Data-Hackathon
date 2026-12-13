"""
Optional FastAPI entry point for when your team runs with Uvicorn.
Calls the exact same `pipeline.analyzer.analyze_text` function as `server.py`.

Run later with:
    uvicorn fastapi_app:app --reload --port 8000
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from pipeline.analyzer import analyze_text, get_health_status
from pipeline.classifier import ModelNotLoadedError
from pipeline.retrieval import IndexNotLoadedError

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


@app.get("/health")
def health_check():
    return get_health_status()


@app.post("/analyze")
def analyze_endpoint(payload: AnalyzeRequest):
    cleaned = payload.text.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Field 'text' must be a non-empty string.")
    if len(cleaned) > MAX_CHARS:
        raise HTTPException(status_code=400, detail=f"Passage exceeds {MAX_CHARS} characters.")
    try:
        return analyze_text(cleaned)
    except (ModelNotLoadedError, IndexNotLoadedError) as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
