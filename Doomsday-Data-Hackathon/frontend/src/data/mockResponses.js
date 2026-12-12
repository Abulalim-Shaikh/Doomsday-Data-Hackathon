// Mock API responses matching the exact POST /analyze contract.
// Used only when VITE_USE_MOCK=true so the frontend works offline while the backend is built.

const FAKE_EXAMPLE_RESPONSE = {
  verdict: "FALSE",
  confidence: 0.93,
  classifier: { label: "FAKE", probability: 0.91 },
  highlighted_words: [
    { word: "SHOCKING", weight: -0.34 },
    { word: "BREAKTHROUGH", weight: -0.22 },
    { word: "secret", weight: -0.29 },
    { word: "PROVED", weight: -0.21 },
    { word: "miracle", weight: -0.36 },
    { word: "overnight", weight: -0.24 },
    { word: "HIDING", weight: -0.28 },
    { word: "DELETED", weight: -0.31 },
  ],
  style_flags: [
    {
      type: "all_caps",
      excerpt: "SHOCKING, BREAKTHROUGH, PROVED, ALL, HIDING, DELETED",
      explanation:
        "All-caps words create emotional urgency instead of presenting verifiable evidence.",
    },
    {
      type: "loaded_language",
      excerpt: "SHOCKING BREAKTHROUGH: Scientists at a secret underground lab...",
      explanation:
        "Words like 'shocking', 'secret', and 'miracle' push emotional reactions rather than facts.",
    },
    {
      type: "absolute_claim",
      excerpt: "...cures ALL memory loss overnight!",
      explanation:
        "Medical and scientific findings rarely apply 100% universally or instantaneously.",
    },
    {
      type: "clickbait",
      excerpt: "Share this before it gets DELETED!!!",
      explanation:
        "Urgent share prompts and repeated exclamation marks discourage careful fact-checking.",
    },
  ],
  claims: [
    {
      claim: "Drinking 5 cups of lemon salt water every morning cures all memory loss overnight.",
      status: "CONTRADICTED",
      evidence: [
        {
          title: "Memory loss and dementia: Myths vs. proven treatments",
          url: "https://www.nia.nih.gov/health/memory-loss-and-forgetfulness",
          source: "National Institute on Aging (NIH)",
          snippet:
            "No drink, food, or home remedy cures all forms of memory loss overnight. A medical evaluation is needed to identify reversible vs. chronic causes.",
        },
        {
          title: "How to spot health misinformation online",
          url: "https://www.who.int/health-topics/infodemic",
          source: "World Health Organization (WHO)",
          snippet:
            "Claims of a hidden household 'miracle cure' suppressed by doctors are a recurring health-misinformation pattern.",
        },
      ],
    },
    {
      claim: "Mainstream doctors are hiding this cure.",
      status: "CONTRADICTED",
      evidence: [
        {
          title: "Evidence-based healthcare and public trial registries",
          url: "https://www.cochrane.org/about-us/evidence-based-health-care",
          source: "Cochrane Evidence",
          snippet:
            "Clinical research findings are published openly in peer-reviewed journals and trial registries rather than concealed.",
        },
      ],
    },
  ],
  explanation:
    "This passage is rated FALSE. According to the National Institute on Aging (NIH), no home remedy cures all memory loss overnight, and WHO guidance notes that 'hidden miracle cure' posts are a classic misinformation pattern. Cochrane Evidence confirms clinical treatments are documented in public peer-reviewed literature rather than hidden.",
  verification_checklist: [
    "Search the claimed remedy alongside 'NIH' or 'PubMed' to look for peer-reviewed clinical studies.",
    "Question posts using ALL CAPS, exclamation marks, or 'share before deleted' urgency.",
    "Check whether a named university, journal, or researcher is cited.",
  ],
  warnings: [
    "Mock mode active (VITE_USE_MOCK=true): showing sample response.",
    "The ML style classifier measures writing tone from 2016–2017 news data, not medical truth.",
  ],
};

const REAL_EXAMPLE_RESPONSE = {
  verdict: "TRUE",
  confidence: 0.89,
  classifier: { label: "REAL", probability: 0.88 },
  highlighted_words: [
    { word: "GENEVA", weight: 0.26 },
    { word: "reported", weight: 0.25 },
    { word: "according", weight: 0.27 },
    { word: "survey", weight: 0.22 },
    { word: "data", weight: 0.21 },
    { word: "published", weight: 0.24 },
    { word: "compared", weight: 0.16 },
  ],
  style_flags: [],
  claims: [
    {
      claim:
        "Global infant DTP three-dose vaccination coverage recovered to around 84% compared with 81% during pandemic disruptions.",
      status: "SUPPORTED",
      evidence: [
        {
          title: "WHO and UNICEF estimates of national immunization coverage",
          url: "https://www.who.int/teams/immunization-vaccines-and-biologicals/immunization-analysis-and-insights/global-monitoring/immunization-coverage/who-unicef-estimates-of-national-immunization-coverage",
          source: "World Health Organization (WHO)",
          snippet:
            "Joint WHO/UNICEF annual estimates monitor global DTP3 recovery after pandemic disruptions while highlighting continuing regional coverage gaps.",
        },
        {
          title: "Immunization Coverage Data Portal",
          url: "https://data.unicef.org/topic/child-health/immunization/",
          source: "UNICEF Data",
          snippet:
            "Global DTP3 coverage stabilized in the mid-80% range in annual joint immunization reports, with uneven recovery across regions.",
        },
      ],
    },
  ],
  explanation:
    "This passage is rated TRUE based on official public-health monitoring records. Joint estimates published by the World Health Organization (WHO) and UNICEF Data track global three-dose DTP recovery into the mid-80% range while noting regional disparities.",
  verification_checklist: [
    "Click the WHO and UNICEF Data links to confirm the exact reporting year and numbers.",
    "Check whether national or regional figures differ from the global average.",
    "Verify the publication date of the article you are studying.",
  ],
  warnings: [
    "Mock mode active (VITE_USE_MOCK=true): showing sample response.",
  ],
};

const SUSPICIOUS_EXAMPLE_RESPONSE = {
  verdict: "SUSPICIOUS",
  confidence: 0.58,
  classifier: { label: "REAL", probability: 0.64 },
  highlighted_words: [
    { word: "widely", weight: -0.14 },
    { word: "reportedly", weight: -0.19 },
    { word: "every", weight: -0.16 },
    { word: "university", weight: 0.19 },
    { word: "researchers", weight: 0.18 },
    { word: "depends", weight: 0.14 },
  ],
  style_flags: [
    {
      type: "missing_attribution",
      excerpt: "A widely shared university study reportedly found...",
      explanation:
        "Phrases like 'widely shared' and 'reportedly' leave out the actual authors, journal, and year.",
    },
    {
      type: "absolute_claim",
      excerpt: "...score 40% higher on every standardized exam.",
      explanation:
        "Sweeping promises like 'every standardized exam' go beyond what small classroom studies show.",
    },
  ],
  claims: [
    {
      claim: "Students who take handwritten notes score 40% higher on every standardized exam.",
      status: "UNVERIFIED",
      evidence: [
        {
          title: "The Pen Is Mightier Than the Keyboard: Advantages of Longhand Over Laptop Note Taking",
          url: "https://journals.sagepub.com/doi/10.1177/0956797614524581",
          source: "Psychological Science (Mueller & Oppenheimer)",
          snippet:
            "Controlled lab experiments reported conceptual-question gains for longhand note-takers in specific lectures, not a blanket 40% increase on every standardized exam.",
        },
        {
          title: "Replication studies on longhand vs. laptop note-taking",
          url: "https://journals.sagepub.com/home/pss",
          source: "Academic Replication Literature",
          snippet:
            "Subsequent classroom replications found smaller and mixed differences depending on subject and test format.",
        },
      ],
    },
  ],
  explanation:
    "This passage is rated SUSPICIOUS. Although the ML classifier leans slightly toward a calm academic style, the claim exaggerates research into a universal 40% exam gain. Psychological Science (Mueller & Oppenheimer) found narrower conceptual benefits in specific settings, and later replication literature shows mixed classroom results.",
  verification_checklist: [
    "Find the named authors and original peer-reviewed journal paper before quoting a statistic.",
    "Check whether an exact figure like '40%' appears in the original paper or was invented in a summary.",
    "Read the limitations section of any cited study.",
  ],
  warnings: [
    "Mock mode active (VITE_USE_MOCK=true): showing sample response.",
    "Notice how calm academic wording can still contain exaggerated numbers—never trust style alone.",
  ],
};

// Fallback response for custom passages pasted while running in mock mode.
function buildCustomMockResponse(text) {
  const flags = [];
  const lower = text.toLowerCase();

  if (/\b[A-Z]{4,}\b/.test(text)) {
    flags.push({
      type: "all_caps",
      excerpt: text.match(/\b[A-Z]{4,}\b/g).slice(0, 3).join(", "),
      explanation: "All-caps words can signal emotional pressure rather than careful reporting.",
    });
  }
  if (/(experts say|scientists say|reportedly|sources claim|widely shared)/i.test(text)) {
    flags.push({
      type: "missing_attribution",
      excerpt: text.slice(0, 110) + (text.length > 110 ? "..." : ""),
      explanation: "Look for named researchers, institutions, or links rather than vague attribution.",
    });
  }
  if (/(!{2,}|\?{2,}|share this)/i.test(text)) {
    flags.push({
      type: "clickbait",
      excerpt: text.slice(0, 110) + (text.length > 110 ? "..." : ""),
      explanation: "Urgent prompts or repeated punctuation often aim to trigger clicks before verification.",
    });
  }

  const firstSentence = text.split(/(?<=[.!?])\s+/)[0] || text.slice(0, 140);
  const looksSensational = flags.length > 0 || lower.includes("miracle") || lower.includes("secret");

  return {
    verdict: "SUSPICIOUS",
    confidence: 0.45,
    classifier: {
      label: looksSensational ? "FAKE" : "REAL",
      probability: looksSensational ? 0.68 : 0.61,
    },
    highlighted_words: [],
    style_flags: flags,
    claims: [
      {
        claim: firstSentence,
        status: "UNVERIFIED",
        evidence: [],
      },
    ],
    explanation:
      "Verdict is SUSPICIOUS (Insufficient evidence). You are running in frontend mock mode (VITE_USE_MOCK=true), so custom text is not searched on the live web. Start the backend server and set VITE_USE_MOCK=false to test custom passages against the backend.",
    verification_checklist: [
      "Search the main claim along with trusted primary sources (.gov, .edu, Reuters, AP).",
      "Check who published the claim, when it was written, and what data is cited.",
      "Look up the topic on Google Fact Check Explorer or academic databases.",
    ],
    warnings: [
      "Mock mode only has pre-built evidence for the 3 sample passages, so custom text defaults honestly to SUSPICIOUS.",
    ],
  };
}

export function getMockAnalysis(text) {
  const lower = text.toLowerCase();

  if (lower.includes("lemon salt water") || lower.includes("cures all memory loss")) {
    return FAKE_EXAMPLE_RESPONSE;
  }
  if (lower.includes("world health organization") && lower.includes("dtp vaccine")) {
    return REAL_EXAMPLE_RESPONSE;
  }
  if (lower.includes("handwritten notes") && lower.includes("40%")) {
    return SUSPICIOUS_EXAMPLE_RESPONSE;
  }

  return buildCustomMockResponse(text);
}
