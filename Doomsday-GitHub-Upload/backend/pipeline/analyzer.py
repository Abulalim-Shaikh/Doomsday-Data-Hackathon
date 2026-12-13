"""
Main orchestrator for POST /analyze and GET /health.

Combines 4 transparent signals:
1) classifier (TF-IDF + Logistic Regression style probability)
2) retrieval  (dataset-only claim matching against REAL vs FAKE training articles)
3) style      (data-calibrated literacy flags & percentile benchmarks)
4) domain     (cosine similarity check against the 2016-2017 news training index)
"""

from pipeline.agent import run_dataset_agent
from pipeline.classifier import (
    explain_words,
    get_model_metadata,
    is_fallback_active,
    is_model_loaded,
    predict_style,
)
from pipeline.literacy_checks import compute_style_benchmarks, run_literacy_checks
from pipeline.retrieval import get_thresholds, is_index_loaded, max_corpus_similarity


def get_health_status() -> dict:
    """Return service readiness details for GET /health."""
    model_loaded = is_model_loaded()
    index_loaded = is_index_loaded()
    meta = get_model_metadata()

    return {
        "status": "ok" if (model_loaded and index_loaded) else "degraded",
        "model_loaded": model_loaded,
        "index_loaded": index_loaded,
        "dataset": meta["dataset"],
        "trained_rows": meta["trained_rows"],
    }


def _build_signals(
    classifier_result: dict,
    claims: list[dict],
    style_flags: list[dict],
    style_benchmarks: list[dict],
    max_similarity: float,
    out_of_domain: bool,
    thresholds: dict,
) -> list[dict]:
    prob_real = float(classifier_result["probability"])
    high_thresh = float(thresholds.get("classifier_high_threshold", 0.65))
    low_thresh = float(thresholds.get("classifier_low_threshold", 0.35))

    # 1. Classifier signal
    if prob_real >= high_thresh:
        clf_leans = "credible"
    elif prob_real <= low_thresh:
        clf_leans = "unreliable"
    else:
        clf_leans = "neutral"

    classifier_signal = {
        "name": "classifier",
        "result": f"{classifier_result['label']} (P(real) = {prob_real:.2f})",
        "leans": clf_leans,
    }

    # 2. Retrieval signal
    statuses = [c["status"] for c in claims]
    has_real = "CONSISTENT_WITH_RELIABLE" in statuses
    has_fake = "MATCHES_KNOWN_MISINFO" in statuses
    has_mixed = "MIXED" in statuses

    if has_real and not has_fake and not has_mixed:
        ret_leans = "credible"
        ret_result = "Claims are consistent with reliable training articles"
    elif has_fake and not has_real and not has_mixed:
        ret_leans = "unreliable"
        ret_result = "Claims match fake-news patterns in the training dataset"
    elif has_mixed or (has_real and has_fake):
        ret_leans = "neutral"
        ret_result = "Retrieved matches appear in both REAL and FAKE articles (mixed)"
    else:
        ret_leans = "neutral"
        ret_result = "No strong claim matches found in the training dataset"

    retrieval_signal = {
        "name": "retrieval",
        "result": ret_result,
        "leans": ret_leans,
    }

    # 3. Style signal (flags + extreme benchmark percentiles)
    extreme_style = any(
        b["metric"] in ("All-caps word ratio", "Exclamations per 100 words")
        and b["value"] > 0
        and b["percentile_vs_real"] >= 90.0
        for b in style_benchmarks
    )
    if len(style_flags) >= 2 or (len(style_flags) == 1 and extreme_style):
        style_leans = "unreliable"
        style_result = f"{len(style_flags)} research-literacy red flag(s) detected"
    elif len(style_flags) == 0:
        style_leans = "credible"
        style_result = "No sensationalism or missing-attribution flags detected"
    else:
        style_leans = "neutral"
        style_result = f"{len(style_flags)} minor style flag detected"

    style_signal = {
        "name": "style",
        "result": style_result,
        "leans": style_leans,
    }

    # 4. Out-of-domain signal
    ood_thresh = float(thresholds.get("out_of_domain_threshold", 0.1444))
    domain_signal = {
        "name": "domain",
        "result": (
            f"Outside the training data (max similarity {max_similarity:.3f} < {ood_thresh:.3f})"
            if out_of_domain
            else f"Within 2016–2017 news domain (max similarity {max_similarity:.3f})"
        ),
        "leans": "neutral" if out_of_domain else "credible",
    }

    return [classifier_signal, retrieval_signal, style_signal, domain_signal]


def _decide_verdict(
    signals: list[dict],
    out_of_domain: bool,
    prob_real: float,
    thresholds: dict,
) -> tuple[str, str]:
    high_thresh = float(thresholds.get("classifier_high_threshold", 0.65))
    low_thresh = float(thresholds.get("classifier_low_threshold", 0.35))

    signal_by_name = {s["name"]: s for s in signals}
    clf_leans = signal_by_name["classifier"]["leans"]
    ret_leans = signal_by_name["retrieval"]["leans"]

    # Rule 1: out of domain always -> SUSPICIOUS
    if out_of_domain:
        verdict = "SUSPICIOUS"
        target_lean = "neutral"
    # Rule 2: classifier & retrieval both lean REAL and prob_real >= high threshold
    elif clf_leans == "credible" and ret_leans == "credible" and prob_real >= high_thresh:
        verdict = "LIKELY_CREDIBLE"
        target_lean = "credible"
    # Rule 3: classifier & retrieval both lean FAKE and prob_real <= low threshold
    elif clf_leans == "unreliable" and ret_leans == "unreliable" and prob_real <= low_thresh:
        verdict = "LIKELY_UNRELIABLE"
        target_lean = "unreliable"
    # Rule 4: disagreement or middle band -> SUSPICIOUS
    else:
        verdict = "SUSPICIOUS"
        target_lean = "neutral"

    agree_count = sum(1 for s in signals if s["leans"] == target_lean)
    return verdict, f"{agree_count} of {len(signals)}"


def _build_explanation(
    verdict: str,
    out_of_domain: bool,
    max_similarity: float,
    classifier_result: dict,
    highlighted_words: list[dict],
    style_benchmarks: list[dict],
    claims: list[dict],
) -> str:
    """Build a template explanation using ONLY actual tool outputs and retrieved article IDs."""
    parts = []

    if out_of_domain:
        parts.append(
            f"Verdict is SUSPICIOUS because this passage appears outside the training data "
            f"(maximum similarity to 2016–2017 training articles is {max_similarity:.3f})."
        )
    elif verdict == "LIKELY_CREDIBLE":
        parts.append(
            "Verdict is LIKELY_CREDIBLE because both the writing-style classifier and "
            "dataset claim retrieval align with reliable reporting patterns."
        )
    elif verdict == "LIKELY_UNRELIABLE":
        parts.append(
            "Verdict is LIKELY_UNRELIABLE because both the writing-style classifier and "
            "dataset claim retrieval align with known misinformation patterns."
        )
    else:
        parts.append(
            "Verdict is SUSPICIOUS because the classifier, dataset retrieval, or style "
            "signals are uncertain or do not agree."
        )

    parts.append(
        f"Style classifier output: {classifier_result['label']} "
        f"(P(real) = {classifier_result['probability']:.2f})."
    )

    if highlighted_words:
        top_terms = ", ".join(
            f"{w['word']} ({w['weight']:+.2f})" for w in highlighted_words[:5]
        )
        parts.append(f"Top LIME style words: {top_terms}.")

    # Highlight notable style benchmark comparisons when relevant.
    excl_bench = next((b for b in style_benchmarks if b["metric"] == "Exclamations per 100 words"), None)
    if excl_bench and excl_bench["value"] > 0:
        parts.append(
            f"Exclamation usage ({excl_bench['value']} per 100 words) is higher than "
            f"{excl_bench['percentile_vs_real']:.0f}% of reliable articles in the dataset."
        )

    # Cite ONLY article IDs actually retrieved in claims[].evidence.
    retrieved_refs = []
    seen_ids = set()
    for claim_item in claims:
        for ev in claim_item.get("evidence", []):
            art_id = ev["article_id"]
            if art_id not in seen_ids:
                seen_ids.add(art_id)
                retrieved_refs.append(f"article #{art_id} [{ev['label']}: {ev['title']}]")

    if retrieved_refs:
        parts.append("Retrieved dataset references: " + "; ".join(retrieved_refs[:4]) + ".")
    else:
        parts.append("No strongly matching reference articles were retrieved from the training dataset.")

    parts.append(
        "Limitations: this is a style-based signal trained on 2016–2017 political and world news only; "
        "informal writing and contractions can lower the REAL score, and similarity to a dataset article is not factual proof."
    )
    return " ".join(parts)


def _build_verification_checklist(
    style_flags: list[dict],
    style_benchmarks: list[dict],
    out_of_domain: bool,
    claims: list[dict],
) -> list[str]:
    """Select static educational checklist items based on which flags and signals fired."""
    checklist = []
    flag_types = {flag["type"] for flag in style_flags}

    attr_bench = next((b for b in style_benchmarks if b["metric"] == "Attribution & quote cues"), None)
    low_attr = attr_bench is not None and attr_bench["value"] == 0

    if "missing_attribution" in flag_types or low_attr:
        checklist.append("Who is quoted? Find the original statement or named source.")

    if flag_types.intersection({"loaded_language", "clickbait", "all_caps"}):
        checklist.append("Does the headline match the article's actual details, or rely on emotional framing?")

    if "absolute_claim" in flag_types:
        checklist.append("Check whether universal claims or percentages omit sample sizes, dates, or exceptions.")

    has_unmatched_claim = any(c["status"] == "NOT_IN_CORPUS" for c in claims)
    if out_of_domain or has_unmatched_claim:
        checklist.append("Check the claim on independent fact-checking sites yourself before relying on this.")

    if len(checklist) < 2:
        checklist.append("Check the publication date, author credentials, and primary data before citing.")

    return checklist


def analyze_text(text: str) -> dict:
    """Run all dataset-only pipeline stages and return the /analyze response contract."""
    thresholds = get_thresholds()
    ood_threshold = float(thresholds.get("out_of_domain_threshold", 0.1444))

    classifier_result = predict_style(text)
    highlighted_words = explain_words(text)
    style_flags = run_literacy_checks(text)
    style_benchmarks = compute_style_benchmarks(text)

    max_sim = max_corpus_similarity(text)
    out_of_domain = max_sim < ood_threshold

    claims = run_dataset_agent(text)

    signals = _build_signals(
        classifier_result=classifier_result,
        claims=claims,
        style_flags=style_flags,
        style_benchmarks=style_benchmarks,
        max_similarity=max_sim,
        out_of_domain=out_of_domain,
        thresholds=thresholds,
    )

    verdict, signals_agree = _decide_verdict(
        signals=signals,
        out_of_domain=out_of_domain,
        prob_real=float(classifier_result["probability"]),
        thresholds=thresholds,
    )

    explanation = _build_explanation(
        verdict=verdict,
        out_of_domain=out_of_domain,
        max_similarity=max_sim,
        classifier_result=classifier_result,
        highlighted_words=highlighted_words,
        style_benchmarks=style_benchmarks,
        claims=claims,
    )

    checklist = _build_verification_checklist(
        style_flags=style_flags,
        style_benchmarks=style_benchmarks,
        out_of_domain=out_of_domain,
        claims=claims,
    )

    warnings = []
    if is_fallback_active():
        warnings.append(
            "WARNING: Trained ML model missing — ALLOW_FALLBACK=true is using keyword heuristics."
        )

    return {
        "verdict": verdict,
        "signals_agree": signals_agree,
        "signals": signals,
        "out_of_domain": out_of_domain,
        "max_similarity": max_sim,
        "classifier": classifier_result,
        "highlighted_words": highlighted_words,
        "style_flags": style_flags,
        "style_benchmarks": style_benchmarks,
        "claims": claims,
        "explanation": explanation,
        "verification_checklist": checklist,
        "warnings": warnings,
    }
