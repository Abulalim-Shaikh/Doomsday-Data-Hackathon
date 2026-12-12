"""
Main orchestrator for POST /analyze.
Combines the classifier, rule-based literacy checks, and fact-check agent
into the exact JSON contract expected by the frontend.
"""

from pipeline.agent import run_fact_check_agent
from pipeline.classifier import explain_words, predict_style
from pipeline.literacy_checks import run_literacy_checks


def analyze_text(text: str) -> dict:
    """Run all pipeline stages and return a single response dictionary."""
    classifier_result = predict_style(text)
    highlighted_words = explain_words(text)
    style_flags = run_literacy_checks(text)
    agent_result = run_fact_check_agent(text)

    return {
        "verdict": agent_result["verdict"],
        "confidence": agent_result["confidence"],
        "classifier": classifier_result,
        "highlighted_words": highlighted_words,
        "style_flags": style_flags,
        "claims": agent_result["claims"],
        "explanation": agent_result["explanation"],
        "verification_checklist": agent_result["verification_checklist"],
        "warnings": agent_result["warnings"],
    }
