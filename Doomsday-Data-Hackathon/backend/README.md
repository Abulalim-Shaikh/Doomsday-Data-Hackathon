# ClaimLens Dummy Backend (`/backend`)

This folder contains a clean, modular dummy backend implementing `POST /analyze` in the exact JSON shape expected by the React frontend.

## Quick Start (Zero Installs Required)

Right now, `server.py` runs with **Python's built-in standard library** so you can test the full frontend <-> backend loop immediately:

```powershell
cd backend
"C:\msys64\mingw64\bin\python.exe" server.py
```

*(If standard `python` 3.11/3.12 is in your PATH later, `python server.py` works too.)*

Server starts at `http://127.0.0.1:8000` with:
- `GET /health`
- `POST /analyze`
- `POST /extract-url` (fetches clean text from a public article URL for the frontend's URL tab)

## Where to Plug In Real ML, XAI, LLM, and RAG Later

Each stage is isolated in `backend/pipeline/`:

1. **`pipeline/classifier.py`**
   - Replace `predict_style(text)` with your trained **TF-IDF + Logistic Regression** (or DistilBERT) model.
   - Replace `explain_words(text)` with **LIME** (`LimeTextExplainer`) or **SHAP** token weights.
2. **`pipeline/literacy_checks.py`**
   - Already runs real rule-based checks (`all_caps`, `loaded_language`, `missing_attribution`, `absolute_claim`, `clickbait`). Expand patterns here anytime.
3. **`pipeline/agent.py`**
   - Replace `run_fact_check_agent(text)` with your **LLM claim extractor + Web Search + Google Fact Check Tools API + RAG** pipeline.
   - Keep the safety rule: if no evidence is found, return `SUSPICIOUS` and `UNVERIFIED`.
4. **`fastapi_app.py`**
   - Once you create a Python virtual environment with `fastapi`, `uvicorn`, `scikit-learn`, `lime`, etc., run:
     ```bash
     uvicorn fastapi_app:app --reload --port 8000
     ```
