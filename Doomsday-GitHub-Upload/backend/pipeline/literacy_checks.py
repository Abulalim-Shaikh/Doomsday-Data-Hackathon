"""
Rule-based research-literacy checks and dataset-calibrated style benchmarks.

Computes 4 style metrics (`caps_ratio`, `exclamations_per_100_words`,
`quote_attribution_count`, `avg_sentence_length`) and compares them against
training-split distributions in `backend/models/style_stats.json`.
"""

import bisect
import json
from pathlib import Path
import re

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
STYLE_STATS_PATH = MODELS_DIR / "style_stats.json"

_STYLE_STATS = None

# Clean sensational/loaded words derived via log-odds (FAKE vs REAL training split)
# from backend/loaded_words_candidates.txt (HTML artifacts and profanity excluded).
LOADED_TERMS = [
    "bigots",
    "whined",
    "hilarious",
    "hissy",
    "wannabe",
    "narcissistic",
    "miserably",
    "ridiculously",
    "creepy",
    "whine",
    "buffoon",
    "snowflakes",
    "clueless",
    "whiny",
    "shady",
    "haters",
    "tantrum",
    "busted",
    "idiot",
    "racists",
    "disgusting",
    "shreds",
    "unreal",
    "awesome",
]

VAGUE_ATTRIBUTIONS = [
    "experts say",
    "scientists say",
    "researchers say",
    "studies show",
    "widely shared",
    "reportedly",
    "sources claim",
    "people are saying",
    "many believe",
]

# Note: "never" and "always" were intentionally removed to avoid false positives
# in normal reporting and quotes.
ABSOLUTE_PATTERNS = [
    r"\bcures?\s+all\b",
    r"\b100%\b",
    r"\bguaranteed\b",
    r"\bevery\s+(?:single|standardized\s+exam)\b",
    r"\bproven\s+fact\b",
]

CLICKBAIT_PATTERNS = [
    r"!{2,}",
    r"\?{2,}",
    r"\bshare\s+this\s+before\b",
    r"\bgets?\s+deleted\b",
    r"\bbreaking\s*:",
    r"\byou\s+won'?t\s+believe\b",
]

ATTRIBUTION_CUE_RE = re.compile(
    r"\b(said|told|according to|spokesman|spokeswoman|spokesperson|reported|stated)\b",
    re.IGNORECASE,
)


def compute_style_metrics(text: str) -> dict:
    """
    Compute the 4 style metrics shared by training-stats extraction and live analysis:
    - caps_ratio: share of 3+ letter words written in ALL CAPS
    - exclamations_per_100_words: exclamation marks per 100 words
    - quote_attribution_count: quote pairs + reporting attribution cues (since clean_news_v2.csv stripped quote chars)
    - avg_sentence_length: average words per sentence
    """
    words = re.findall(r"[A-Za-z0-9']+", text)
    word_count = max(1, len(words))

    alpha_3plus = re.findall(r"\b[A-Za-z]{3,}\b", text)
    caps_words = [w for w in alpha_3plus if w.isupper()]
    caps_ratio = len(caps_words) / max(1, len(alpha_3plus))

    exclamations_per_100 = (text.count("!") / word_count) * 100.0

    quote_pairs = (text.count('"') // 2) + text.count("\u201c")
    attribution_cues = len(ATTRIBUTION_CUE_RE.findall(text))
    quote_attribution_count = float(quote_pairs + attribution_cues)

    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    avg_sentence_length = word_count / max(1, len(sentences))

    return {
        "caps_ratio": round(float(caps_ratio), 4),
        "exclamations_per_100_words": round(float(exclamations_per_100), 2),
        "quote_attribution_count": round(float(quote_attribution_count), 2),
        "avg_sentence_length": round(float(avg_sentence_length), 2),
    }


def _get_style_stats() -> dict | None:
    global _STYLE_STATS
    if not STYLE_STATS_PATH.exists():
        return None
    if _STYLE_STATS is None:
        _STYLE_STATS = json.loads(STYLE_STATS_PATH.read_text(encoding="utf-8"))
    return _STYLE_STATS


def _percentile_rank(value: float, sorted_percentiles: list[float]) -> float:
    """Estimate % of training articles strictly below `value` on the p0..p100 grid."""
    if not sorted_percentiles:
        return 50.0
    pos = bisect.bisect_left(sorted_percentiles, value)
    pct = (pos / len(sorted_percentiles)) * 100.0
    return round(min(100.0, max(0.0, pct)), 1)


def compute_style_benchmarks(text: str) -> list[dict]:
    """Compare passage style metrics against REAL and FAKE training-split percentiles."""
    stats = _get_style_stats()
    if stats is None:
        return []

    metrics = compute_style_metrics(text)
    metric_labels = {
        "caps_ratio": "All-caps word ratio",
        "exclamations_per_100_words": "Exclamations per 100 words",
        "quote_attribution_count": "Attribution & quote cues",
        "avg_sentence_length": "Average sentence length (words)",
    }

    benchmarks = []
    for key, label in metric_labels.items():
        val = metrics[key]
        real_pct = _percentile_rank(val, stats["REAL"].get(key, []))
        fake_pct = _percentile_rank(val, stats["FAKE"].get(key, []))
        benchmarks.append({
            "metric": label,
            "value": val,
            "percentile_vs_real": real_pct,
            "percentile_vs_fake": fake_pct,
        })
    return benchmarks


def _get_sentence_excerpt(text: str, start_idx: int, end_idx: int) -> str:
    """Grab a short readable snippet around a matched phrase."""
    left = max(0, start_idx - 30)
    right = min(len(text), end_idx + 40)
    snippet = text[left:right].strip()
    if left > 0:
        snippet = "..." + snippet
    if right < len(text):
        snippet = snippet + "..."
    return snippet


def run_literacy_checks(text: str) -> list:
    """Return a list of style_flags matching the API contract."""
    flags = []
    lower_text = text.lower()

    # 1. ALL-CAPS shouting (ignoring common acronyms and wire-style city datelines like "WASHINGTON —")
    allowed_acronyms = {"NASA", "USA", "UN", "UK", "EU", "COVID", "NATO", "FBI", "GOP"}
    dateline_match = re.match(r"^\s*([A-Z][A-Z\s]{1,20})\s*[—–-]\s+", text)
    dateline_offset = dateline_match.end() if dateline_match else 0
    caps_matches = [
        m for m in re.finditer(r"\b[A-Z]{3,}\b", text)
        if m.start() >= dateline_offset and m.group(0) not in allowed_acronyms
    ]
    if caps_matches:
        sample = ", ".join(dict.fromkeys(m.group(0) for m in caps_matches[:4]))
        flags.append({
            "type": "all_caps",
            "excerpt": sample,
            "explanation": "All-caps words are often used to trigger urgency or emotion instead of presenting calm evidence.",
        })

    # 2. Loaded / emotional language
    found_loaded = []
    first_loaded_match = None
    for term in LOADED_TERMS:
        match = re.search(rf"\b{re.escape(term)}\b", lower_text)
        if match:
            found_loaded.append(term)
            if first_loaded_match is None:
                first_loaded_match = match
    if found_loaded and first_loaded_match:
        flags.append({
            "type": "loaded_language",
            "excerpt": _get_sentence_excerpt(text, first_loaded_match.start(), first_loaded_match.end()),
            "explanation": f"Emotionally charged terms ({', '.join(found_loaded[:3])}) try to persuade you through feelings rather than data.",
        })

    # 3. Missing / vague attribution
    for phrase in VAGUE_ATTRIBUTIONS:
        match = re.search(rf"\b{re.escape(phrase)}\b", lower_text)
        if match:
            flags.append({
                "type": "missing_attribution",
                "excerpt": _get_sentence_excerpt(text, match.start(), match.end()),
                "explanation": "Vague phrases like 'experts say' or 'widely shared' skip naming who did the work or where the study was published.",
            })
            break

    # 4. Absolute claims
    for pattern in ABSOLUTE_PATTERNS:
        match = re.search(pattern, lower_text)
        if match:
            flags.append({
                "type": "absolute_claim",
                "excerpt": _get_sentence_excerpt(text, match.start(), match.end()),
                "explanation": "Absolute claims ('100%', 'guaranteed', 'proven fact') often oversimplify nuanced or incomplete evidence.",
            })
            break

    # 5. Clickbait / share-bait patterns
    for pattern in CLICKBAIT_PATTERNS:
        match = re.search(pattern, lower_text)
        if match:
            flags.append({
                "type": "clickbait",
                "excerpt": _get_sentence_excerpt(text, match.start(), match.end()),
                "explanation": "Urgent share prompts or excessive punctuation pressure readers to spread a claim before verifying it.",
            })
            break

    return flags
