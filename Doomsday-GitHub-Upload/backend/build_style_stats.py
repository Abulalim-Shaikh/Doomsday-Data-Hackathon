"""
Computes training-split style distributions and log-odds loaded-word candidates.

Outputs:
    backend/models/style_stats.json         (p0..p100 for REAL & FAKE training articles)
    backend/loaded_words_candidates.txt     (for manual human review before activating)

Usage (from inside backend/):
    python build_style_stats.py
"""

from collections import Counter
import json
import math
from pathlib import Path
import re

import numpy as np
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

from build_index import find_dataset_path, load_exact_splits
from pipeline.literacy_checks import compute_style_metrics

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"
STYLE_STATS_PATH = MODELS_DIR / "style_stats.json"
CANDIDATES_PATH = BASE_DIR / "loaded_words_candidates.txt"

CONTRACTION_AND_TIME_EXCLUDES = {
    "didn", "isn", "wasn", "weren", "doesn", "don", "won", "wouldn", "couldn",
    "shouldn", "hasn", "haven", "hadn", "ain", "aren", "cant", "wont", "dont",
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
    "january", "february", "march", "april", "june", "july", "august",
    "september", "october", "november", "december",
}

MID_SENTENCE_WORD_RE = re.compile(r"([.!?]\s+)?\b([A-Za-z]{4,})\b")


def compute_style_distributions(train_df, text_col: str) -> dict:
    """Compute 101 percentile points (p0..p100) per metric separately for REAL and FAKE."""
    buckets = {
        "REAL": {
            "caps_ratio": [],
            "exclamations_per_100_words": [],
            "quote_attribution_count": [],
            "avg_sentence_length": [],
        },
        "FAKE": {
            "caps_ratio": [],
            "exclamations_per_100_words": [],
            "quote_attribution_count": [],
            "avg_sentence_length": [],
        },
    }

    for row in train_df.itertuples(index=False):
        label_name = "REAL" if int(row.label) == 1 else "FAKE"
        text = getattr(row, text_col)
        metrics = compute_style_metrics(text)
        for key, val in metrics.items():
            buckets[label_name][key].append(val)

    percentiles = np.arange(0, 101, 1)
    output = {"REAL": {}, "FAKE": {}}

    for label_name in ("REAL", "FAKE"):
        for metric_key, values in buckets[label_name].items():
            grid = np.percentile(values, percentiles)
            output[label_name][metric_key] = [round(float(x), 4) for x in grid]

    return output


def extract_loaded_word_candidates(train_df, text_col: str, min_count: int = 50, top_n: int = 60) -> list[dict]:
    """
    Rank words strongly over-represented in FAKE vs REAL training articles via log-odds.
    Excludes stop words, contraction stems, and words mostly capitalized mid-sentence (proper names).
    """
    fake_counts = Counter()
    real_counts = Counter()
    mid_cap_counts = Counter()
    total_word_counts = Counter()
    total_fake_tokens = 0
    total_real_tokens = 0

    for row in train_df.itertuples(index=False):
        is_real = int(row.label) == 1
        text = getattr(row, text_col)

        for idx, match in enumerate(MID_SENTENCE_WORD_RE.finditer(text)):
            after_punct = match.group(1) is not None
            word_raw = match.group(2)
            word_low = word_raw.lower()

            total_word_counts[word_low] += 1
            if idx > 0 and not after_punct and word_raw[0].isupper() and not word_raw.isupper():
                mid_cap_counts[word_low] += 1

            if is_real:
                real_counts[word_low] += 1
                total_real_tokens += 1
            else:
                fake_counts[word_low] += 1
                total_fake_tokens += 1

    vocab = [
        w for w, cnt in total_word_counts.items()
        if cnt >= min_count
        and w not in ENGLISH_STOP_WORDS
        and w not in CONTRACTION_AND_TIME_EXCLUDES
        and (mid_cap_counts[w] / cnt) < 0.35  # filter out proper names/places
    ]

    vocab_size = max(1, len(vocab))
    candidates = []
    for word in vocab:
        f_cnt = fake_counts[word]
        r_cnt = real_counts[word]
        p_fake = (f_cnt + 1.0) / (total_fake_tokens + vocab_size)
        p_real = (r_cnt + 1.0) / (total_real_tokens + vocab_size)
        log_odds = math.log(p_fake / p_real)
        if log_odds > 0.7 and f_cnt >= 50:
            candidates.append({
                "word": word,
                "log_odds": round(log_odds, 3),
                "fake_count": f_cnt,
                "real_count": r_cnt,
            })

    candidates.sort(key=lambda item: item["log_odds"], reverse=True)
    return candidates[:top_n]


def main():
    csv_path = find_dataset_path()
    _, train_df, _, _, _, text_col = load_exact_splits(csv_path)
    print(f"Computing style distributions on {len(train_df):,} training articles...")

    stats = compute_style_distributions(train_df, text_col)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    STYLE_STATS_PATH.write_text(json.dumps(stats, indent=2), encoding="utf-8")
    print(f"Saved style distributions to: {STYLE_STATS_PATH}")

    print("Computing log-odds loaded-word candidates (FAKE vs REAL, min count 50)...")
    candidates = extract_loaded_word_candidates(train_df, text_col)

    lines = [
        "# Candidate Loaded/Sensational Words Derived from Training Split (FAKE vs REAL Log-Odds)",
        "# Proper names (capitalized mid-sentence >= 35%), stop words, and contraction stems excluded.",
        "# Please review this file manually and tell me which words to keep in literacy_checks.py.",
        "#",
        "# rank | word | log_odds_fake_vs_real | fake_count | real_count",
    ]
    for rank, item in enumerate(candidates, start=1):
        lines.append(
            f"{rank:>2}. {item['word']:<18} | log_odds={item['log_odds']:<6} | fake={item['fake_count']:<6} | real={item['real_count']}"
        )

    CANDIDATES_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Saved {len(candidates)} candidate words to: {CANDIDATES_PATH}")


if __name__ == "__main__":
    main()
