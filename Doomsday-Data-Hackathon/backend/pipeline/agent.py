"""
Dummy Fact-Checking Agent (Claim Extraction + Web Search / Google Fact Check + RAG).

HOW TO UPGRADE LATER:
1. Extract 1-3 checkable factual claims using an LLM.
2. Query Google Fact Check Tools API + web search for each claim.
3. Run RAG over retrieved snippets so `explanation` ONLY cites sources in `evidence`.
4. If no reliable evidence is found, ALWAYS return `SUSPICIOUS` (never guess).
"""

import re


def _split_candidate_claims(text: str) -> list:
    """Extract up to 2 short sentences from custom user text as placeholder claims."""
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text.strip()) if len(s.strip()) > 20]
    if not sentences:
        trimmed = text.strip()
        return [trimmed[:160]] if trimmed else []
    return sentences[:2]


def run_fact_check_agent(text: str) -> dict:
    """
    Returns dummy claims, verdict, confidence, grounded explanation, checklist, and warnings.
    Demo passages return curated examples showing TRUE, FALSE, and SUSPICIOUS flows;
    any other text honestly returns SUSPICIOUS / UNVERIFIED until the live search agent is wired up.
    """
    lower = text.lower()

    # Demo Case 1: Obvious fake health claim
    if "lemon salt water" in lower or ("cures all memory loss" in lower):
        return {
            "verdict": "FALSE",
            "confidence": 0.93,
            "claims": [
                {
                    "claim": "Drinking 5 cups of lemon salt water every morning cures all memory loss overnight.",
                    "status": "CONTRADICTED",
                    "evidence": [
                        {
                            "title": "Memory loss and dementia: Myths vs. proven treatments",
                            "url": "https://www.nia.nih.gov/health/memory-loss-and-forgetfulness",
                            "source": "National Institute on Aging (NIH)",
                            "snippet": "No drink, food, or home remedy has been shown to cure all forms of memory loss overnight. Evaluation by a clinician is needed to identify reversible vs. chronic causes.",
                        },
                        {
                            "title": "Fact Check: Viral lemon-water cure claims lack clinical evidence",
                            "url": "https://www.who.int/health-topics/infodemic",
                            "source": "World Health Organization — Infodemic Guidance",
                            "snippet": "Posts claiming a simple household mixture cures complex neurological conditions overnight are a recurring misinformation pattern.",
                        },
                    ],
                },
                {
                    "claim": "Mainstream doctors are hiding this cure.",
                    "status": "CONTRADICTED",
                    "evidence": [
                        {
                            "title": "How medical treatments are tested and published",
                            "url": "https://www.cochrane.org/about-us/evidence-based-health-care",
                            "source": "Cochrane Evidence",
                            "snippet": "Verified clinical trials are published in peer-reviewed registries worldwide rather than withheld from the public.",
                        }
                    ],
                },
            ],
            "explanation": (
                "This passage is rated FALSE. According to the National Institute on Aging (NIH), "
                "no household drink or home remedy cures all forms of memory loss overnight, and "
                "WHO infodemic guidance notes that 'overnight miracle cure' posts are a common "
                "misinformation pattern. Peer-reviewed clinical trials are documented publicly "
                "(Cochrane Evidence), contradicting the claim that doctors are hiding a secret cure."
            ),
            "verification_checklist": [
                "Search the exact remedy plus 'NIH' or 'PubMed' to see if clinical trials exist.",
                "Watch for 'miracle cure' or 'they are hiding this' conspiracy framing.",
                "Check whether a named university, journal, or medical institution is cited.",
                "Be cautious of high salt intake recommendations without medical supervision.",
            ],
            "warnings": [
                "Dummy backend response: demo evidence shown for this sample passage.",
                "ML classifier score reflects writing style only, not medical validity.",
            ],
        }

    # Demo Case 2: Real wire-style report (WHO/UNICEF vaccination)
    if "world health organization" in lower and "dtp vaccine" in lower:
        return {
            "verdict": "TRUE",
            "confidence": 0.89,
            "claims": [
                {
                    "claim": "Global infant coverage for three doses of the DTP vaccine was around 84% compared with 81% during pandemic disruptions.",
                    "status": "SUPPORTED",
                    "evidence": [
                        {
                            "title": "WHO and UNICEF immunization coverage estimates",
                            "url": "https://www.who.int/teams/immunization-vaccines-and-biologicals/immunization-analysis-and-insights/global-monitoring/immunization-coverage/who-unicef-estimates-of-national-immunization-coverage",
                            "source": "World Health Organization (WHO)",
                            "snippet": "WHO and UNICEF annual WUENIC estimates track global DTP3 coverage recovery after pandemic-era declines, while noting regional disparities.",
                        },
                        {
                            "title": "UNICEF Data: Immunization Coverage",
                            "url": "https://data.unicef.org/topic/child-health/immunization/",
                            "source": "UNICEF Data",
                            "snippet": "Joint WHO/UNICEF immunization monitoring shows global DTP3 coverage stabilizing in the mid-80% range while gaps persist in vulnerable regions.",
                        },
                    ],
                }
            ],
            "explanation": (
                "This passage is rated TRUE based on the cited public health monitoring reports. "
                "Both the World Health Organization (WHO) and UNICEF Data publish joint annual "
                "immunization estimates tracking global DTP3 recovery into the mid-80% range after "
                "pandemic disruptions, while highlighting remaining regional gaps."
            ),
            "verification_checklist": [
                "Open the official WHO or UNICEF dataset link to confirm the exact year and percentage.",
                "Check the publication date on the news report to verify which survey year is quoted.",
                "Look for regional breakdowns rather than assuming every country has the same rate.",
            ],
            "warnings": [
                "Dummy backend response: demo evidence shown for this sample passage.",
            ],
        }

    # Demo Case 3: Tricky / Mixed claim (handwritten notes 40% higher)
    if "handwritten notes" in lower and "40%" in lower:
        return {
            "verdict": "SUSPICIOUS",
            "confidence": 0.58,
            "claims": [
                {
                    "claim": "Students who take handwritten notes score 40% higher on every standardized exam.",
                    "status": "UNVERIFIED",
                    "evidence": [
                        {
                            "title": "The Pen Is Mightier Than the Keyboard: Advantages of Longhand Over Laptop Note Taking",
                            "url": "https://journals.sagepub.com/doi/10.1177/0956797614524581",
                            "source": "Psychological Science (Mueller & Oppenheimer)",
                            "snippet": "Lab studies found conceptual-question advantages for longhand note-takers in specific lecture settings, not a universal 40% gain across every standardized exam.",
                        },
                        {
                            "title": "Replication efforts on laptop vs. longhand note-taking",
                            "url": "https://journals.sagepub.com/home/pss",
                            "source": "Academic Replication Studies",
                            "snippet": "Follow-up classroom studies show smaller, mixed effects depending on subject matter, test type, and study habits.",
                        },
                    ],
                }
            ],
            "explanation": (
                "This passage is rated SUSPICIOUS because it stretches a real research topic into an "
                "unsupported blanket statistic. While Psychological Science (Mueller & Oppenheimer) "
                "reported conceptual benefits of longhand notes in specific lab tasks, follow-up "
                "academic replication studies show mixed results—not a universal 40% boost on every "
                "standardized exam."
            ),
            "verification_checklist": [
                "Track down the original peer-reviewed paper instead of relying on 'widely shared' summaries.",
                "Check sample size, control group, and whether an exact percentage like '40%' appears in the paper.",
                "Look for follow-up replication studies before citing a single study in an assignment.",
            ],
            "warnings": [
                "Dummy backend response: demo evidence shown for this sample passage.",
                "Notice how a real-sounding study can still exaggerate numbers.",
            ],
        }

    # Default honest behavior for any custom text typed by the student or judge:
    # Because the live web search / RAG agent is not connected yet, NEVER guess TRUE or FALSE.
    candidate_claims = _split_candidate_claims(text)
    claims = [
        {
            "claim": claim_text,
            "status": "UNVERIFIED",
            "evidence": [],
        }
        for claim_text in candidate_claims
    ]

    return {
        "verdict": "SUSPICIOUS",
        "confidence": 0.45,
        "claims": claims,
        "explanation": (
            "Verdict is SUSPICIOUS (Insufficient evidence). This dummy backend does not yet run live "
            "web search or Google Fact Check lookups for custom passages, so no retrieved sources "
            "are available to support or contradict these claims. Connect your search + RAG agent "
            "in backend/pipeline/agent.py to verify custom claims."
        ),
        "verification_checklist": [
            "Copy the key factual claim and search it alongside primary sources (.gov, .edu, Reuters, AP).",
            "Check if the original article names its author, publication date, and data source.",
            "Look up the claim on Google Fact Check Explorer or Snopes/PolitiFact.",
            "Compare at least two independent news or academic outlets before citing.",
        ],
        "warnings": [
            "Live search and RAG are not connected yet (dummy backend mode), so custom text cannot be verified and defaults to SUSPICIOUS.",
            "Style classifier score reflects writing tone only, never factual truth.",
        ],
    }
