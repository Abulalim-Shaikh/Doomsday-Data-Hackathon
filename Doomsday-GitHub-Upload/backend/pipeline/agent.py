"""
Dataset-only Claim Extraction and Reference Retrieval Agent (no LLM, no external APIs).

Extracts up to 3 checkable claim sentences using simple rules and compares each
claim separately against REAL and FAKE articles in the training retrieval index.
"""

import re

from pipeline.retrieval import get_thresholds, search

NUMBER_RE = re.compile(r"\b\d+(?:\.\d+)?%?")
QUOTE_OR_ATTR_RE = re.compile(
    r'["\u201c]|\b(said|told|according to|reported|confirmed|announced|claimed)\b',
    re.IGNORECASE,
)
MID_ENTITY_RE = re.compile(r"(?<!^)(?<![.!?]\s)\b[A-Z][a-z]{2,}\b")
ABSOLUTE_CUE_RE = re.compile(
    r"\b(all|every|none|100%|guaranteed|proven|only|completely)\b",
    re.IGNORECASE,
)


def _score_sentence(sentence: str) -> int:
    """Rank candidate sentences by how claim-like they are."""
    score = 0
    if NUMBER_RE.search(sentence):
        score += 3
    if QUOTE_OR_ATTR_RE.search(sentence):
        score += 2
    if MID_ENTITY_RE.search(sentence):
        score += 2
    if ABSOLUTE_CUE_RE.search(sentence):
        score += 2
    if len(sentence.split()) >= 8:
        score += 1
    return score


def extract_claims(text: str, max_claims: int = 3) -> list[str]:
    """
    Pick up to 3 candidate claim sentences using rule-based cues
    (numbers, quotes/attribution, named entities, or absolute terms).
    """
    cleaned = text.strip()
    if not cleaned:
        return []

    raw_sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", cleaned) if s.strip()]
    long_enough = [s for s in raw_sentences if len(s) >= 25 and len(s.split()) >= 5]

    candidates = long_enough if long_enough else raw_sentences[:1]
    if len(candidates) <= max_claims:
        return candidates

    scored = [
        (idx, _score_sentence(sentence), sentence)
        for idx, sentence in enumerate(candidates)
    ]
    # Keep top-scoring sentences, then restore their original reading order.
    top_scored = sorted(scored, key=lambda item: (-item[1], item[0]))[:max_claims]
    top_scored.sort(key=lambda item: item[0])
    return [item[2] for item in top_scored]


def run_dataset_agent(text: str) -> list[dict]:
    """
    For each extracted claim, query REAL and FAKE articles separately in the training index.
    Returns claim objects matching the new POST /analyze contract.
    """
    thresholds = get_thresholds()
    claim_threshold = float(thresholds.get("claim_match_threshold", 0.25))

    claim_sentences = extract_claims(text, max_claims=3)
    claims_output = []

    for claim_text in claim_sentences:
        real_hits = search(claim_text, k=3, label="REAL")
        fake_hits = search(claim_text, k=3, label="FAKE")

        strong_real = [h for h in real_hits if h["similarity"] >= claim_threshold]
        strong_fake = [h for h in fake_hits if h["similarity"] >= claim_threshold]

        if strong_real and not strong_fake:
            status = "CONSISTENT_WITH_RELIABLE"
            evidence = strong_real[:3]
        elif strong_fake and not strong_real:
            status = "MATCHES_KNOWN_MISINFO"
            evidence = strong_fake[:3]
        elif strong_real and strong_fake:
            status = "MIXED"
            combined = strong_real[:2] + strong_fake[:2]
            combined.sort(key=lambda h: h["similarity"], reverse=True)
            evidence = combined
        else:
            status = "NOT_IN_CORPUS"
            evidence = []

        claims_output.append({
            "claim": claim_text,
            "status": status,
            "evidence": evidence,
        })

    return claims_output
