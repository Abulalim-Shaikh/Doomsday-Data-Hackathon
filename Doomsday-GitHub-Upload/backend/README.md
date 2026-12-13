# ClaimLens Backend (`/backend`)

Dataset-only Python backend implementing `GET /health` and `POST /analyze`.

## Dataset Setup

Place the cleaned ISOT Fake/Real news dataset (`clean_news_v2.csv`, ~37k articles from 2016–2017 political & world news with columns `title`, `text`, `content`, `label`) in the repository root or `data/`. *(Never commit CSV datasets to Git.)*

## Exact Build & Run Order

```powershell
cd backend
python -m pip install -r requirements.txt

# 1. Train the TF-IDF + Logistic Regression classifier (80/20 split)
python train_model.py

# 2. Build the 80% training-split retrieval index & calibrate thresholds
python build_index.py

# 3. Compute training-split style distributions & log-odds loaded-word candidates
python build_style_stats.py

# 4. Start the backend server (http://127.0.0.1:8000)
python server.py
```

*(Or run with FastAPI: `python -m uvicorn fastapi_app:app --reload --port 8000`.)*

## Honesty & Limitations

- The classifier learns **2016–2017 writing style** (political/world news), not factual truth.
- Informal writing and contractions can lower `P(real)` because training articles were cleaned/formalized.
- Dataset retrieval (`retrieval_index.joblib`) checks topic/word similarity within the 80% training split — similarity to a `REAL` article is **not** proof of factual truth.
- No external web search, LLM calls, or external fact-check APIs are used at `/analyze` time.

## Pipeline Modules (`backend/pipeline/`)

1. **`classifier.py`** — Loads `models/tfidf_logreg.joblib` (raises `503` if missing unless `ALLOW_FALLBACK=true`), adds the `UNCERTAIN` band (`0.35 < P(real) < 0.65`), and runs deterministic LIME (`random_state=42`, `num_samples=1000`).
2. **`retrieval.py`** — Cosine-similarity search over `models/retrieval_index.joblib` with near-duplicate collapsing (`> 0.95`) and best-sentence snippets (no URLs).
3. **`literacy_checks.py`** — Style flags + data-calibrated percentile benchmarks against `models/style_stats.json`.
4. **`agent.py`** — Rule-based claim extractor (up to 3 sentences) + separate REAL/FAKE dataset lookup.
5. **`analyzer.py`** — 4-signal verdict engine (`LIKELY_CREDIBLE`, `LIKELY_UNRELIABLE`, `SUSPICIOUS`) and template explanation citing only retrieved dataset `article_id`s.

## Running Acceptance Tests

```powershell
cd backend
python tests/test_pipeline.py -v
```
