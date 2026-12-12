"""
Rule-based research-literacy checks.
These checks run directly on the input text (no ML model needed) to spot
writing habits that students should question when evaluating a source.
"""

import re

LOADED_TERMS = [
    "shocking",
    "miracle",
    "secret",
    "hiding",
    "hoax",
    "exposed",
    "disaster",
    "corrupt",
    "scandal",
    "terrifying",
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

ABSOLUTE_PATTERNS = [
    r"\bcures?\s+all\b",
    r"\b100%\b",
    r"\bguaranteed\b",
    r"\balways\b",
    r"\bnever\b",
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

    # 1. ALL-CAPS shouting (ignoring common 2-4 letter acronyms like WHO, USA, NASA, DTP)
    allowed_acronyms = {"WHO", "UNICEF", "NASA", "DTP", "USA", "UN", "UK", "EU", "COVID", "GENEVA"}
    caps_matches = [
        m for m in re.finditer(r"\b[A-Z]{3,}\b", text)
        if m.group(0) not in allowed_acronyms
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
                "explanation": "Scientific and real-world findings rarely apply 100% of the time; absolute claims often oversimplify or exaggerate.",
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
