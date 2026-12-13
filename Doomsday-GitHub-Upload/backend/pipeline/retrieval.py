"""
Dataset-only TF-IDF cosine-similarity retrieval module.

Loads `backend/models/retrieval_index.joblib` (built ONLY from the 80% training split)
and `backend/models/thresholds.json`. Never invents URLs or external sources.
"""

import json
from pathlib import Path
import re

import numpy as np

from pipeline.classifier import MODELS_DIR, ModelNotLoadedError, _get_model

INDEX_PATH = MODELS_DIR / "retrieval_index.joblib"
THRESHOLDS_PATH = MODELS_DIR / "thresholds.json"

_INDEX = None
_THRESHOLDS = None


class IndexNotLoadedError(RuntimeError):
    """Raised when the retrieval index or thresholds file is missing or unreadable."""


def _get_index() -> dict:
    """Load and cache the sparse training retrieval index."""
    global _INDEX
    if not INDEX_PATH.exists():
        _INDEX = None
        raise IndexNotLoadedError(
            f"Retrieval index not found at '{INDEX_PATH}'. Run 'python build_index.py' inside backend/ first."
        )

    if _INDEX is not None:
        return _INDEX

    try:
        import joblib

        _INDEX = joblib.load(INDEX_PATH)
        return _INDEX
    except Exception as exc:
        _INDEX = None
        raise IndexNotLoadedError(f"Failed to load retrieval index '{INDEX_PATH}': {exc}") from exc


def is_index_loaded() -> bool:
    """Return True if retrieval_index.joblib exists and loads cleanly."""
    try:
        return _get_index() is not None
    except IndexNotLoadedError:
        return False


def get_thresholds() -> dict:
    """Load calibrated thresholds from models/thresholds.json."""
    global _THRESHOLDS
    if not THRESHOLDS_PATH.exists():
        _THRESHOLDS = None
        raise IndexNotLoadedError(
            f"Thresholds file not found at '{THRESHOLDS_PATH}'. Run 'python build_index.py' inside backend/ first."
        )
    if _THRESHOLDS is None:
        _THRESHOLDS = json.loads(THRESHOLDS_PATH.read_text(encoding="utf-8"))
    return _THRESHOLDS


def _best_matching_snippet(article_text: str, query_vec, vectorizer, max_chars: int = 240) -> str:
    """Pick the sentence inside the retrieved article with highest cosine similarity to the query."""
    cleaned = article_text.strip()
    if not cleaned:
        return ""

    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", cleaned) if len(s.strip()) >= 20]
    if not sentences:
        snippet = cleaned[:max_chars].strip()
        return snippet + ("..." if len(cleaned) > max_chars else "")

    sent_vecs = vectorizer.transform(sentences[:60])
    scores = np.asarray((sent_vecs @ query_vec.T).toarray()).ravel()
    best_idx = int(np.argmax(scores))
    best = sentences[best_idx]

    if len(best) > max_chars:
        best = best[: max_chars - 3].rstrip() + "..."
    return best


def max_corpus_similarity(query_text: str) -> float:
    """Return the highest cosine similarity between query_text and any indexed training article."""
    model = _get_model()
    if model is None:
        raise ModelNotLoadedError("Classifier vectorizer unavailable for similarity check.")
    index = _get_index()
    vectorizer = model.named_steps["tfidf"]

    query_vec = vectorizer.transform([query_text]).astype(np.float32)
    if query_vec.nnz == 0:
        return 0.0

    sims = np.asarray((index["matrix"] @ query_vec.T).toarray()).ravel()
    return round(float(sims.max()), 4) if sims.size > 0 else 0.0


def search(query_text: str, k: int = 3, label: str | None = None) -> list[dict]:
    """
    Search the training index using cosine similarity.
    Collapses near-duplicate articles (pairwise similarity > 0.95) into one hit.
    """
    model = _get_model()
    if model is None:
        raise ModelNotLoadedError("Classifier vectorizer unavailable for retrieval.")
    index = _get_index()
    vectorizer = model.named_steps["tfidf"]

    query_vec = vectorizer.transform([query_text]).astype(np.float32)
    if query_vec.nnz == 0:
        return []

    matrix = index["matrix"]
    labels = index["labels"]

    if label is not None:
        candidate_indices = np.where(labels == label)[0]
    else:
        candidate_indices = np.arange(matrix.shape[0])

    if candidate_indices.size == 0:
        return []

    sub_matrix = matrix[candidate_indices]
    sims = np.asarray((sub_matrix @ query_vec.T).toarray()).ravel()

    # Check top 25 candidates in descending similarity order so duplicate collapsing still finds k hits.
    top_count = min(25, sims.size)
    top_local = np.argpartition(sims, -top_count)[-top_count:]
    top_local = top_local[np.argsort(sims[top_local])[::-1]]

    kept_vectors = []
    results = []

    for local_idx in top_local:
        sim_score = float(sims[local_idx])
        if sim_score <= 0.0:
            break

        row_idx = int(candidate_indices[local_idx])
        cand_vec = matrix[row_idx]

        # Collapse near-duplicates (similarity > 0.95 to any already selected hit).
        is_duplicate = False
        for kept_vec in kept_vectors:
            pair_sim = float((cand_vec @ kept_vec.T).toarray()[0, 0])
            if pair_sim > 0.95:
                is_duplicate = True
                break

        if is_duplicate:
            continue

        kept_vectors.append(cand_vec)
        results.append({
            "article_id": int(index["article_ids"][row_idx]),
            "title": str(index["titles"][row_idx]),
            "label": str(labels[row_idx]),
            "similarity": round(sim_score, 4),
            "snippet": _best_matching_snippet(index["texts"][row_idx], query_vec, vectorizer),
        })

        if len(results) >= k:
            break

    return results
