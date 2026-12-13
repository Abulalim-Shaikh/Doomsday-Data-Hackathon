"""
Builds the dataset-only TF-IDF retrieval index and calibrates thresholds from data.

Reproduces the exact 80/20 train/test split from `train_model.py`, indexes ONLY
the 80% training split (preventing test data leakage), and saves:
    backend/models/retrieval_index.joblib
    backend/models/thresholds.json

Usage (from inside backend/):
    python build_index.py
"""

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split

BASE_DIR = Path(__file__).resolve().parent
REPO_ROOT = BASE_DIR.parent
MODELS_DIR = BASE_DIR / "models"
MODEL_PATH = MODELS_DIR / "tfidf_logreg.joblib"
INDEX_PATH = MODELS_DIR / "retrieval_index.joblib"
THRESHOLDS_PATH = MODELS_DIR / "thresholds.json"

CANDIDATE_CSV_PATHS = [
    REPO_ROOT / "clean_news_v2.csv",
    REPO_ROOT / "data" / "clean_news_v2.csv",
]


def find_dataset_path() -> Path:
    for candidate in CANDIDATE_CSV_PATHS:
        if candidate.exists():
            return candidate
    raise FileNotFoundError(
        "Could not find clean_news_v2.csv in the repo root or data/ folder."
    )


def load_exact_splits(csv_path: Path):
    """Reproduce the exact cleaning, deduplication, and 80/20 split of train_model.py."""
    df = pd.read_csv(csv_path)
    text_col = "content" if "content" in df.columns else "text"

    # Match train_model.py cleaning and deduplication row-for-row.
    df = df[["title", "text", text_col, "label"]].copy()
    df[text_col] = df[text_col].fillna("").astype(str).str.strip()
    df["title"] = df["title"].fillna("").astype(str).str.strip()
    df["text"] = df["text"].fillna("").astype(str).str.strip()
    df = df[df[text_col].str.len() > 0]
    df["label"] = df["label"].astype(int)
    df = df.drop_duplicates(subset=[text_col]).reset_index(drop=True)

    train_idx, test_idx = train_test_split(
        df.index.to_numpy(),
        test_size=0.2,
        random_state=42,
        stratify=df["label"],
    )
    train_df = df.iloc[train_idx].reset_index(drop=True)
    test_df = df.iloc[test_idx].reset_index(drop=True)
    return df, train_df, test_df, train_idx, test_idx, text_col


def compute_ood_threshold(train_matrix, test_matrix, batch_size: int = 500) -> tuple[float, dict]:
    """
    Compute max cosine similarity of each held-out TEST article against the training index,
    and set out_of_domain_threshold at the 5th percentile.
    """
    n_test = test_matrix.shape[0]
    max_sims = np.empty(n_test, dtype=np.float32)

    for start in range(0, n_test, batch_size):
        end = min(start + batch_size, n_test)
        sim_block = test_matrix[start:end] @ train_matrix.T
        max_sims[start:end] = np.asarray(sim_block.max(axis=1).toarray()).ravel()

    p1, p5, p10, p50 = np.percentile(max_sims, [1, 5, 10, 50])
    stats = {
        "p01": round(float(p1), 4),
        "p05": round(float(p5), 4),
        "p10": round(float(p10), 4),
        "p50": round(float(p50), 4),
    }
    return round(float(p5), 4), stats


def tune_classifier_thresholds(model, train_df: pd.DataFrame, text_col: str) -> dict:
    """
    Use a 10% validation slice inside the training split (never touching the test split)
    to verify high/low classifier probability thresholds for >=99% precision on confident calls.
    """
    _, val_df = train_test_split(
        train_df,
        test_size=0.1,
        random_state=42,
        stratify=train_df["label"],
    )
    probs = model.predict_proba(val_df[text_col])[:, 1]
    y_val = val_df["label"].to_numpy()

    best_high = 0.75
    best_low = 0.25

    # Pick lowest high_threshold >= 0.65 that reaches >= 99% precision on REAL calls.
    for candidate in np.arange(0.65, 0.96, 0.05):
        mask = probs >= candidate
        if mask.sum() > 50:
            precision = float((y_val[mask] == 1).mean())
            if precision >= 0.99:
                best_high = round(float(candidate), 2)
                break

    # Pick highest low_threshold <= 0.35 that reaches >= 99% precision on FAKE calls.
    for candidate in np.arange(0.35, 0.04, -0.05):
        mask = probs <= candidate
        if mask.sum() > 50:
            precision = float((y_val[mask] == 0).mean())
            if precision >= 0.99:
                best_low = round(float(candidate), 2)
                break

    confident_mask = (probs >= best_high) | (probs <= best_low)
    confident_acc = (
        round(float(accuracy_score(y_val[confident_mask], (probs[confident_mask] >= 0.5).astype(int))), 4)
        if confident_mask.any()
        else 0.0
    )

    return {
        "classifier_high_threshold": best_high,
        "classifier_low_threshold": best_low,
        "classifier_uncertain_low": 0.35,
        "classifier_uncertain_high": 0.65,
        "validation_confident_accuracy": confident_acc,
        "validation_abstain_rate": round(float(1.0 - confident_mask.mean()), 4),
    }


def calibrate_claim_threshold(vectorizer, train_df: pd.DataFrame, text_col: str) -> float:
    """
    Compute a data-driven sentence-level similarity threshold without self-match bias:
    match sentences from a 10% validation slice against the remaining 90% training articles
    and take the median (50th percentile) similarity.
    """
    tr_sub, val_sub = train_test_split(
        train_df,
        test_size=0.1,
        random_state=42,
        stratify=train_df["label"],
    )
    sub_matrix = vectorizer.transform(tr_sub[text_col]).astype(np.float32)

    sample_sentences = []
    for text in val_sub["text"].head(400):
        first_sentence = text.split(". ")[0].strip()
        if len(first_sentence) >= 40:
            sample_sentences.append(first_sentence[:240])

    if not sample_sentences:
        return 0.24

    sent_vecs = vectorizer.transform(sample_sentences).astype(np.float32)
    sim_block = sent_vecs @ sub_matrix.T
    top_sims = np.asarray(sim_block.max(axis=1).toarray()).ravel()
    p50 = float(np.percentile(top_sims, 50))
    return round(p50, 4)


def main():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Missing {MODEL_PATH}. Run 'python train_model.py' first."
        )

    csv_path = find_dataset_path()
    print(f"Loading dataset from: {csv_path}")
    _, train_df, test_df, train_idx, _, text_col = load_exact_splits(csv_path)
    print(f"Indexing ONLY training split: {len(train_df):,} articles (held-out test: {len(test_df):,}).")

    model = joblib.load(MODEL_PATH)
    vectorizer = model.named_steps["tfidf"]

    train_matrix = vectorizer.transform(train_df[text_col]).astype(np.float32)
    test_matrix = vectorizer.transform(test_df[text_col]).astype(np.float32)

    print("Calibrating out-of-domain threshold on held-out test split...")
    ood_threshold, ood_stats = compute_ood_threshold(train_matrix, test_matrix)
    print(f"Held-out test max-similarity percentiles: {ood_stats}")
    print(f"Set out_of_domain_threshold = {ood_threshold} (5th percentile)")

    print("Tuning classifier decision thresholds on training validation slice...")
    clf_thresholds = tune_classifier_thresholds(model, train_df, text_col)
    print("Classifier thresholds:", clf_thresholds)

    print("Calibrating claim-sentence match threshold on validation slice...")
    claim_threshold = calibrate_claim_threshold(vectorizer, train_df, text_col)
    print(f"Set claim_match_threshold = {claim_threshold}")

    index_payload = {
        "matrix": train_matrix,
        "article_ids": train_idx.astype(np.int32),
        "titles": train_df["title"].tolist(),
        "labels": np.where(train_df["label"].to_numpy() == 1, "REAL", "FAKE"),
        "texts": train_df["text"].tolist(),
        "dataset": csv_path.name,
        "trained_rows": int(len(train_df)),
    }

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(index_payload, INDEX_PATH, compress=3)

    thresholds_payload = {
        "out_of_domain_threshold": ood_threshold,
        "ood_percentiles_on_test": ood_stats,
        "claim_match_threshold": claim_threshold,
        **clf_thresholds,
    }
    THRESHOLDS_PATH.write_text(json.dumps(thresholds_payload, indent=2), encoding="utf-8")

    print(f"\nSaved retrieval index to: {INDEX_PATH}")
    print(f"Saved thresholds to     : {THRESHOLDS_PATH}")


if __name__ == "__main__":
    main()
