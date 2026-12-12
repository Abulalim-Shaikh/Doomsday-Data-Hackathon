"""
Dummy ML style classifier + word-level explainability (LIME/SHAP placeholder).

HOW TO UPGRADE LATER:
1. Load your trained TF-IDF vectorizer + Logistic Regression (or DistilBERT) model.
2. Replace `predict_style(text)` with `model.predict_proba(...)`.
3. Replace `explain_words(text)` with LIME (`LimeTextExplainer`) or SHAP token weights.
"""

import re

# Simple word lists used only by the dummy classifier to imitate wire-style vs. sensational style.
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


def predict_style(text: str) -> dict:
    """Return dummy style classification: {"label": "REAL" | "FAKE", "probability": float}."""
    tokens = re.findall(r"[a-zA-Z]+", text.lower())
    score = 0.0

    for token in tokens:
        if token in FAKE_STYLE_WORDS:
            score += FAKE_STYLE_WORDS[token]
        elif token in REAL_STYLE_WORDS:
            score += REAL_STYLE_WORDS[token]

    # Small penalty for lots of ALL-CAPS words or exclamation marks.
    all_caps_count = len(re.findall(r"\b[A-Z]{3,}\b", text))
    exclamations = text.count("!")
    score -= all_caps_count * 0.12 + exclamations * 0.08

    if score < 0:
        probability = min(0.96, round(0.62 + min(abs(score), 1.5) * 0.22, 2))
        return {"label": "FAKE", "probability": probability}

    if score > 0.2:
        probability = min(0.95, round(0.62 + min(score, 1.5) * 0.20, 2))
        return {"label": "REAL", "probability": probability}

    return {"label": "REAL", "probability": 0.54}


def explain_words(text: str) -> list:
    """
    Return dummy LIME-style weights for words found in the text.
    Positive weight = pushes toward REAL style.
    Negative weight = pushes toward FAKE style.
    """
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
