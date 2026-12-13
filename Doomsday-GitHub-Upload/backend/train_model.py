"""
Trains the TF-IDF + Logistic Regression style classifier on the cleaned ISOT dataset.

Usage (from inside backend/):
    python train_model.py

Outputs:
    backend/models/tfidf_logreg.joblib   (trained sklearn Pipeline)
    backend/models/metrics.json          (accuracy, F1, confusion matrix)
"""

import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

BASE_DIR = Path(__file__).resolve().parent
REPO_ROOT = BASE_DIR.parent
MODELS_DIR = BASE_DIR / "models"

# Look for the dataset either in repo root or inside data/.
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


def main():
    csv_path = find_dataset_path()
    print(f"Loading dataset from: {csv_path}")

    df = pd.read_csv(csv_path)

    # Keep only valid rows with text content and binary label (0 = FAKE, 1 = REAL).
    text_col = "content" if "content" in df.columns else "text"
    df = df[[text_col, "label"]].dropna()
    df[text_col] = df[text_col].astype(str).str.strip()
    df = df[df[text_col].str.len() > 0]
    df["label"] = df["label"].astype(int)

    # Remove duplicate articles so the test split has no exact copy of training rows.
    before_dedup = len(df)
    df = df.drop_duplicates(subset=[text_col]).reset_index(drop=True)
    print(f"Loaded {before_dedup:,} rows ({len(df):,} unique articles).")
    print("Label counts (0=FAKE, 1=REAL):", df["label"].value_counts().to_dict())

    # 80% training / 20% test split, keeping the same Real/Fake ratio in both sets.
    X_train, X_test, y_train, y_test = train_test_split(
        df[text_col],
        df["label"],
        test_size=0.2,
        random_state=42,
        stratify=df["label"],
    )

    # Single sklearn Pipeline: converts text into TF-IDF weights, then runs Logistic Regression.
    model = Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                lowercase=True,
                stop_words="english",
                ngram_range=(1, 2),
                max_features=50000,
                sublinear_tf=True,
                min_df=2,
            ),
        ),
        (
            "clf",
            LogisticRegression(
                max_iter=1000,
                random_state=42,
            ),
        ),
    ])

    print("Training TF-IDF + Logistic Regression model...")
    model.fit(X_train, y_train)

    # Evaluate on the held-out 20% test set.
    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    f1_real = f1_score(y_test, y_pred, pos_label=1)
    f1_macro = f1_score(y_test, y_pred, average="macro")
    cm = confusion_matrix(y_test, y_pred).tolist()

    print("\n--- Test Set Evaluation ---")
    print(f"Accuracy : {acc:.4f}")
    print(f"F1 (REAL): {f1_real:.4f}")
    print(f"F1 Macro : {f1_macro:.4f}")
    print("\nClassification Report (0=FAKE, 1=REAL):")
    print(classification_report(y_test, y_pred, target_names=["FAKE (0)", "REAL (1)"]))

    # Save trained pipeline + evaluation metrics.
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    model_path = MODELS_DIR / "tfidf_logreg.joblib"
    metrics_path = MODELS_DIR / "metrics.json"

    joblib.dump(model, model_path)
    metrics = {
        "dataset": csv_path.name,
        "total_unique_rows": int(len(df)),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "accuracy": round(float(acc), 4),
        "f1_real": round(float(f1_real), 4),
        "f1_macro": round(float(f1_macro), 4),
        "confusion_matrix": cm,
    }
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    print(f"\nSaved model to  : {model_path}")
    print(f"Saved metrics to: {metrics_path}")


if __name__ == "__main__":
    main()
