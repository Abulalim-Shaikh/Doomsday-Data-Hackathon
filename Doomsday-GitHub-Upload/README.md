# ClaimLens — Misinformation & Fact-Checking Study Assistant

**Team:** The Daemons (`TEAM26`) — TRIGON 2.0 ML Hackathon (Problem Code303, Education/Knowledge)

A dataset-only study assistant combining a TF-IDF + Logistic Regression style classifier (trained on the ISOT Fake/Real News dataset), deterministic LIME word explanations, data-calibrated research-literacy benchmarks, and TF-IDF retrieval over the training split (`LIKELY_CREDIBLE`, `LIKELY_UNRELIABLE`, or `SUSPICIOUS`).

> **Honesty & Limitations:**
> - The ML model evaluates **writing style** trained on **2016–2017 political and world news only** — never factual truth.
> - Informal writing and contractions can lower the `REAL` score.
> - Retrieving a similar `REAL` article shows topic coverage in the dataset, **not** factual proof.
> - No external web search, fact-check APIs, or LLM calls run during `/analyze`.

---

## Project Structure

```text
Doomsday-Data-Hackathon/
├── .gitignore          # Ignores CSVs, retrieval_index.joblib, and .env (commits tfidf_logreg.joblib)
├── README.md           # Project overview, run order, and limitations
├── backend/
│   ├── train_model.py          # 1. Trains TF-IDF + Logistic Regression (80/20 split)
│   ├── build_index.py          # 2. Builds training retrieval index & calibrates thresholds
│   ├── build_style_stats.py    # 3. Computes style percentile distributions & log-odds candidates
│   ├── server.py               # 4. Local HTTP server (GET /health, POST /analyze)
│   ├── fastapi_app.py          # Optional FastAPI entry point
│   ├── models/                 # tfidf_logreg.joblib, metrics.json, thresholds.json, style_stats.json
│   ├── pipeline/               # classifier, retrieval, literacy_checks, agent, analyzer
│   └── tests/test_pipeline.py  # Acceptance tests
└── frontend/                   # Modular React + Vite + Tailwind CSS app
    ├── .env.example
    └── src/
```

---

## Dataset Setup

Place the cleaned ISOT dataset (`clean_news_v2.csv`, columns: `title`, `text`, `content`, `label` where `1 = REAL`, `0 = FAKE`) in the repository root or `data/`.

---

## Running the Backend (Exact Order)

```powershell
cd backend
python -m pip install -r requirements.txt
python train_model.py
python build_index.py
python build_style_stats.py
python server.py
```

*(If `python` isn't on PATH in an open terminal, use `& "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"`.)*

---

## Running the Frontend

```powershell
cd frontend
npm.cmd install
Copy-Item .env.example .env
# Set VITE_USE_MOCK=false inside frontend/.env to connect to server.py
npm.cmd run dev
```

Open `http://localhost:5173` in Microsoft Edge.
