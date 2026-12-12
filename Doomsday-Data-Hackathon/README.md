# ClaimLens — Misinformation & Fact-Checking Study Assistant

**Team:** The Daemons (`TEAM26`) — TRIGON 2.0 ML Hackathon (Problem Code303, Education/Knowledge)

A student study assistant pairing an ML writing-style classifier (trained on the ISOT Fake/Real News dataset) with explainability (LIME), rule-based research-literacy checks, and an agentic fact-checking workflow (`TRUE`, `FALSE`, or `SUSPICIOUS`).

> **Important honesty note:** The ML classifier checks **writing style and publisher tone** (2016–2017 news data), **not factual truth**. Missing or conflicting evidence always returns `SUSPICIOUS` rather than a guess.

---

## Project Structure

```text
Doomsday-Data-Hackathon/
├── .gitignore          # Excludes datasets (data/, *.csv), .env files, and node_modules/
├── README.md           # Project overview and run instructions
├── backend/            # Modular Python dummy backend (POST /analyze) ready for ML/LLM/RAG
│   ├── server.py       # Zero-install HTTP server
│   ├── fastapi_app.py  # Optional FastAPI entry point
│   └── pipeline/       # Isolated classifier, literacy checks, agent, and analyzer modules
└── frontend/           # Modular React + Vite + Tailwind CSS app
    ├── .env.example    # Env template (VITE_USE_MOCK, VITE_API_BASE_URL)
    └── src/
        ├── config/     # Central app settings & env variables
        ├── data/       # 3 example passages + frontend mock responses
        ├── services/   # API client switching mock vs. backend POST /analyze
        └── components/ # Modular panels (Input, Loading, Verdict, LIME Text, Flags, Claims, Checklist)
```

---

## Running the Frontend

### 1. Install dependencies (first time only)
```powershell
cd frontend
npm.cmd install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` inside `frontend/`:
```powershell
Copy-Item .env.example .env
```

- **Mock Mode (1 terminal only):** Keep `VITE_USE_MOCK=true` in `frontend/.env`.
- **Connected to Backend (2 terminals):** Set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL=http://localhost:8000` in `frontend/.env`, and start the backend (see below).

### 3. Start the frontend dev server
```powershell
npm.cmd run dev
```
Open `http://localhost:5173` in Microsoft Edge or another browser.

### 4. Production build check
```powershell
npm.cmd run build
```

---

## Running the Dummy Backend

```powershell
cd backend
"C:\msys64\mingw64\bin\python.exe" server.py
```
*(Or `python server.py` if Python is on your system PATH.)*

The server listens on `http://127.0.0.1:8000` and exposes:
- `GET /health`
- `POST /analyze` with `{ "text": "..." }`
- `POST /extract-url` with `{ "url": "https://..." }` (used by the **From URL** tab)

The frontend also supports uploading **`.txt`, `.pdf`, `.doc`, and `.docx`** files in the **Upload File** tab (parsed locally in the browser).

See [backend/README.md](backend/README.md) for where to plug in your trained TF-IDF + Logistic Regression model, LIME weights, and LLM + Web Search + RAG agent.
