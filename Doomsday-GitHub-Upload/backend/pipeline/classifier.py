"""
ML style classifier (TF-IDF + Logistic Regression) + LIME word-level explainability.

Loads the trained sklearn Pipeline from `backend/models/tfidf_logreg.joblib`
and explains predictions using LIME (`LimeTextExplainer`).
Raises `ModelNotLoadedError` (resulting in HTTP 503) if the trained model is missing,
unless `ALLOW_FALLBACK=true` is explicitly set in the environment.
"""

import json
import os
from pathlib import Path
import re

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
MODEL_PATH = MODELS_DIR / "tfidf_logreg.joblib"
METRICS_PATH = MODELS_DIR / "metrics.json"

UNCERTAIN_LOW = 0.35
UNCERTAIN_HIGH = 0.65

_MODEL = None


class ModelNotLoadedError(RuntimeError):
    """Raised when the trained classifier model file is missing or unreadable."""


def _is_fallback_allowed() -> bool:
    return os.environ.get("ALLOW_FALLBACK", "").strip().lower() == "true"


# Fallback word weights used ONLY when ALLOW_FALLBACK=true and no .joblib model exists.
FAKE_STYLE_WORDS = {
    "shocking": -0.34,
    "breakthrough": -0.22,
    "secret": -0.29,
    "miracle": -0.36,
    "cure": -0.25,
    "overnight": -0.24,
    "hiding": -0.28,
    "pharma": -0.26,
    "deleted": -0.31,
    "share": -0.18,
    "breaking": -0.21,
    "hoax": -0.32,
    "exposed": -0.27,
    "guaranteed": -0.23,
    "mainstream": -0.19,
    "underground": -0.24,
    "widely": -0.14,
    "reportedly": -0.19,
}

REAL_STYLE_WORDS = {
    "reported": 0.25,
    "according": 0.27,
    "survey": 0.22,
    "data": 0.21,
    "published": 0.24,
    "university": 0.19,
    "officials": 0.23,
    "spokesperson": 0.22,
    "researchers": 0.18,
    "organization": 0.24,
    "coverage": 0.17,
    "annual": 0.18,
    "geneva": 0.26,
    "percent": 0.15,
    "compared": 0.16,
}


def _get_model():
    """Load the trained TF-IDF + Logistic Regression pipeline or raise ModelNotLoadedError."""
    global _MODEL

    if not MODEL_PATH.exists():
        _MODEL = None
        if _is_fallback_allowed():
            return None
        raise ModelNotLoadedError(
            f"Trained classifier model not found at '{MODEL_PATH}'. Run 'python train_model.py' inside backend/ first."
        )

    if _MODEL is not None:
        return _MODEL

    try:
        import joblib

        _MODEL = joblib.load(MODEL_PATH)
        return _MODEL
    except Exception as exc:
        _MODEL = None
        if _is_fallback_allowed():
            print(f"[classifier] ALLOW_FALLBACK=true after load failure: {exc}")
            return None
        raise ModelNotLoadedError(f"Failed to load classifier model at '{MODEL_PATH}': {exc}") from exc


def is_model_loaded() -> bool:
    """Return True if the trained TF-IDF + Logistic Regression model is available and loads."""
    try:
        return _get_model() is not None
    except ModelNotLoadedError:
        return False


def is_fallback_active() -> bool:
    """Return True only when the trained model is absent AND ALLOW_FALLBACK=true is active."""
    return not is_model_loaded() and _is_fallback_allowed()


def get_model_metadata() -> dict:
    """Return dataset name and trained row count from models/metrics.json."""
    default = {"dataset": "clean_news_v2.csv", "trained_rows": 0}
    if not METRICS_PATH.exists():
        return default
    try:
        data = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
        return {
            "dataset": str(data.get("dataset") or default["dataset"]),
            "trained_rows": int(data.get("train_rows") or 0),
        }
    except Exception:
        return default


def _get_lime_explainer():
    """Return a fresh deterministic LIME explainer per call so random_state=42 never drifts."""
    from lime.lime_text import LimeTextExplainer

    return LimeTextExplainer(class_names=["FAKE", "REAL"], random_state=42)


def _label_from_prob_real(prob_real: float) -> str:
    if UNCERTAIN_LOW < prob_real < UNCERTAIN_HIGH:
        return "UNCERTAIN"
    return "REAL" if prob_real >= UNCERTAIN_HIGH else "FAKE"


def _fallback_predict_style(text: str) -> dict:
    tokens = re.findall(r"[a-zA-Z]+", text.lower())
    score = 0.0
    for token in tokens:
        if token in FAKE_STYLE_WORDS:
            score += FAKE_STYLE_WORDS[token]
        elif token in REAL_STYLE_WORDS:
            score += REAL_STYLE_WORDS[token]

    score -= len(re.findall(r"\b[A-Z]{3,}\b", text)) * 0.12 + text.count("!") * 0.08
    prob_real = max(0.05, min(0.95, 0.5 + score * 0.35))
    return {
        "label": _label_from_prob_real(prob_real),
        "probability": round(prob_real, 4),
    }


def _fallback_explain_words(text: str) -> list:
    seen = set()
    highlights = []
    for raw_word in re.findall(r"[A-Za-z]+", text):
        lower = raw_word.lower()
        if lower in seen:
            continue
        if lower in FAKE_STYLE_WORDS:
            seen.add(lower)
            highlights.append({"word": raw_word, "weight": FAKE_STYLE_WORDS[lower]})
        elif lower in REAL_STYLE_WORDS:
            seen.add(lower)
            highlights.append({"word": raw_word, "weight": REAL_STYLE_WORDS[lower]})
        elif raw_word.isupper() and len(raw_word) >= 3:
            seen.add(lower)
            highlights.append({"word": raw_word, "weight": -0.18})
    return highlights[:12]


def _linear_tfidf_word_weights(model, text: str) -> list:
    """Fast deterministic fallback using TF-IDF weight * LogisticRegression coefficient."""
    vectorizer = model.named_steps["tfidf"]
    clf = model.named_steps["clf"]
    vec = vectorizer.transform([text])
    feature_names = vectorizer.get_feature_names_out()
    coefs = clf.coef_[0]

    seen = set()
    items = []
    for idx in vec.indices:
        term = str(feature_names[idx])
        if " " in term:
            continue
        score = float(vec[0, idx] * coefs[idx])
        if abs(score) >= 0.01 and term not in seen:
            seen.add(term)
            items.append({"word": term, "weight": round(score, 4)})

    items.sort(key=lambda x: abs(x["weight"]), reverse=True)
    return items[:12]


def predict_style(text: str) -> dict:
    """
    Return {"label": "REAL" | "FAKE" | "UNCERTAIN", "probability": float}
    where `probability` is P(real) in [0.0, 1.0].
    """
    model = _get_model()
    if model is None:
        return _fallback_predict_style(text)

    prob_real = float(model.predict_proba([text])[0][1])
    return {
        "label": _label_from_prob_real(prob_real),
        "probability": round(prob_real, 4),
    }


def explain_words(text: str) -> list:
    """
    Return deterministic LIME word weights (random_state=42, num_samples=1000).
    Positive weight = pushes toward REAL (class 1).
    Negative weight = pushes toward FAKE (class 0).
    """
    model = _get_model()
    if model is None:
        return _fallback_explain_words(text)

    words = re.findall(r"[A-Za-z0-9']+", text)
    if len(words) < 2:
        return _linear_tfidf_word_weights(model, text)

    try:
        explainer = _get_lime_explainer()
        explanation = explainer.explain_instance(
            text,
            model.predict_proba,
            num_features=12,
            num_samples=1000,
            labels=(1,),
        )
        raw_weights = explanation.as_list(label=1)
        results = [
            {"word": str(word), "weight": round(float(weight), 4)}
            for word, weight in raw_weights
            if abs(float(weight)) >= 0.005
        ]
        return results if results else _linear_tfidf_word_weights(model, text)
    except Exception as exc:
        print(f"[classifier] LIME fallback due to: {exc}")
        return _linear_tfidf_word_weights(model, text)
