// Dataset-only mock responses matching the POST /analyze response contract.
// Used ONLY when VITE_USE_MOCK=true (contains zero external links or outside organizations).

const FAKE_TEST_RESPONSE = {
  verdict: "LIKELY_UNRELIABLE",
  signals_agree: "3 of 4",
  signals: [
    { name: "classifier", result: "FAKE (P(real) = 0.20)", leans: "unreliable" },
    { name: "retrieval", result: "Claims match fake-news patterns in the training dataset", leans: "unreliable" },
    { name: "style", result: "1 research-literacy red flag(s) detected", leans: "unreliable" },
    { name: "domain", result: "Within 2016–2017 news domain (max similarity 0.335)", leans: "credible" },
  ],
  out_of_domain: false,
  max_similarity: 0.3353,
  classifier: { label: "FAKE", probability: 0.2033 },
  highlighted_words: [
    { word: "Century", weight: -0.1518 },
    { word: "Wire", weight: -0.1479 },
    { word: "21st", weight: -0.1225 },
    { word: "Friday", weight: 0.1062 },
    { word: "comment", weight: 0.0797 },
    { word: "presidential", weight: 0.0691 },
    { word: "night", weight: -0.0622 },
  ],
  style_flags: [
    {
      type: "all_caps",
      excerpt: "HAVE, YOUR, SHOUT",
      explanation:
        "All-caps words are often used to trigger urgency or emotion instead of presenting calm evidence.",
    },
  ],
  style_benchmarks: [
    { metric: "All-caps word ratio", value: 0.0732, percentile_vs_real: 99.0, percentile_vs_fake: 93.1 },
    { metric: "Exclamations per 100 words", value: 0.0, percentile_vs_real: 0.0, percentile_vs_fake: 0.0 },
    { metric: "Attribution & quote cues", value: 0.0, percentile_vs_real: 0.0, percentile_vs_fake: 0.0 },
    { metric: "Average sentence length (words)", value: 17.0, percentile_vs_real: 5.9, percentile_vs_fake: 27.7 },
  ],
  claims: [
    {
      claim:
        "21st Century Wire asks HAVE YOUR SHOUT: Friday night in Chicago saw an unprecedented incident where flash mobs from an opposing political party were successful in shutting down a presidential political rally.",
      status: "MATCHES_KNOWN_MISINFO",
      evidence: [
        {
          article_id: 13744,
          title: "Chicago Community Organizers Mobilize Flash Mobs to Shut Down Trump Campaign Rally",
          label: "FAKE",
          similarity: 0.3396,
          snippet:
            "Last night saw an unprecedented incident where flash mobs from an opposing political party were successful in shutting down a presidential political rally...",
        },
        {
          article_id: 9239,
          title: "SHOUT POLL: Should Apple Give Backdoor Access to iPhones?",
          label: "FAKE",
          similarity: 0.2547,
          snippet:
            "21st Century Wire asks HAVE YOUR SHOUT: Apple CEO Tim Cook publicly rejected an unprecedented US Federal Court order...",
        },
      ],
    },
  ],
  explanation:
    "Verdict is LIKELY_UNRELIABLE because both the writing-style classifier and dataset claim retrieval align with known misinformation patterns. Style classifier output: FAKE (P(real) = 0.20). Top LIME style words: Century (-0.15), Wire (-0.15), 21st (-0.12), Friday (+0.11), comment (+0.08). Retrieved dataset references: article #13744 [FAKE: Chicago Community Organizers Mobilize Flash Mobs to Shut Down Trump Campaign Rally]; article #9239 [FAKE: SHOUT POLL: Should Apple Give Backdoor Access to iPhones?]. Limitations: this is a style-based signal trained on 2016–2017 political and world news only; informal writing and contractions can lower the REAL score, and similarity to a dataset article is not factual proof.",
  verification_checklist: [
    "Who is quoted? Find the original statement or named source.",
    "Does the headline match the article's actual details, or rely on emotional framing?",
    "Check the claim on independent fact-checking sites yourself before relying on this.",
  ],
  warnings: [],
};

const REAL_TEST_RESPONSE = {
  verdict: "LIKELY_CREDIBLE",
  signals_agree: "4 of 4",
  signals: [
    { name: "classifier", result: "REAL (P(real) = 0.87)", leans: "credible" },
    { name: "retrieval", result: "Claims are consistent with reliable training articles", leans: "credible" },
    { name: "style", result: "No sensationalism or missing-attribution flags detected", leans: "credible" },
    { name: "domain", result: "Within 2016–2017 news domain (max similarity 0.364)", leans: "credible" },
  ],
  out_of_domain: false,
  max_similarity: 0.3645,
  classifier: { label: "REAL", probability: 0.8737 },
  highlighted_words: [
    { word: "said", weight: 0.1594 },
    { word: "Tuesday", weight: 0.133 },
    { word: "Korea", weight: 0.1092 },
    { word: "like", weight: -0.1019 },
    { word: "North", weight: 0.0736 },
    { word: "oil", weight: 0.0483 },
    { word: "United", weight: 0.0438 },
  ],
  style_flags: [],
  style_benchmarks: [
    { metric: "All-caps word ratio", value: 0.0, percentile_vs_real: 0.0, percentile_vs_fake: 0.0 },
    { metric: "Exclamations per 100 words", value: 0.0, percentile_vs_real: 0.0, percentile_vs_fake: 0.0 },
    { metric: "Attribution & quote cues", value: 1.0, percentile_vs_real: 3.0, percentile_vs_fake: 24.8 },
    { metric: "Average sentence length (words)", value: 37.0, percentile_vs_real: 99.0, percentile_vs_fake: 99.0 },
  ],
  claims: [
    {
      claim:
        "The United States will have to work with other countries to deny North Korea access to basics like oil and will have to consider whether to impose secondary sanctions on those doing business with North Korea, US Secretary of State Rex Tillerson said on Tuesday.",
      status: "CONSISTENT_WITH_RELIABLE",
      evidence: [
        {
          article_id: 23903,
          title: "US weighs sanctions on countries doing business with North Korea",
          label: "REAL",
          similarity: 0.4289,
          snippet:
            "Tillerson said the United States would have to work with other countries to deny North Korea access to basics such as oil and will have to consider whether to impose sanctions on those doing business with North Korea.",
        },
        {
          article_id: 28298,
          title: "Tillerson: China could do more to curb oil exports to N.Korea",
          label: "REAL",
          similarity: 0.3216,
          snippet:
            "US Secretary of State Rex Tillerson on Thursday welcomed Chinese efforts toward North Korea amid tensions over Pyongyang s nuclear weapons program...",
        },
      ],
    },
  ],
  explanation:
    "Verdict is LIKELY_CREDIBLE because both the writing-style classifier and dataset claim retrieval align with reliable reporting patterns. Style classifier output: REAL (P(real) = 0.87). Top LIME style words: said (+0.16), Tuesday (+0.13), Korea (+0.11), like (-0.10), North (+0.07). Retrieved dataset references: article #23903 [REAL: US weighs sanctions on countries doing business with North Korea]; article #28298 [REAL: Tillerson: China could do more to curb oil exports to N.Korea]. Limitations: this is a style-based signal trained on 2016–2017 political and world news only; informal writing and contractions can lower the REAL score, and similarity to a dataset article is not factual proof.",
  verification_checklist: [
    "Check the claim on independent fact-checking sites yourself before relying on this.",
    "Check the publication date, author credentials, and primary data before citing.",
  ],
  warnings: [],
};

const AMBIGUOUS_TEST_RESPONSE = {
  verdict: "SUSPICIOUS",
  signals_agree: "1 of 4",
  signals: [
    { name: "classifier", result: "UNCERTAIN (P(real) = 0.48)", leans: "neutral" },
    { name: "retrieval", result: "Claims are consistent with reliable training articles", leans: "credible" },
    { name: "style", result: "No sensationalism or missing-attribution flags detected", leans: "credible" },
    { name: "domain", result: "Within 2016–2017 news domain (max similarity 0.200)", leans: "credible" },
  ],
  out_of_domain: false,
  max_similarity: 0.2,
  classifier: { label: "UNCERTAIN", probability: 0.4774 },
  highlighted_words: [
    { word: "Sen", weight: -0.1911 },
    { word: "said", weight: 0.1846 },
    { word: "elect", weight: 0.1568 },
    { word: "Trump", weight: -0.0898 },
    { word: "Advisor", weight: -0.0757 },
    { word: "experts", weight: 0.0468 },
  ],
  style_flags: [],
  style_benchmarks: [
    { metric: "All-caps word ratio", value: 0.0, percentile_vs_real: 0.0, percentile_vs_fake: 0.0 },
    { metric: "Exclamations per 100 words", value: 0.0, percentile_vs_real: 0.0, percentile_vs_fake: 0.0 },
    { metric: "Attribution & quote cues", value: 1.0, percentile_vs_real: 3.0, percentile_vs_fake: 24.8 },
    { metric: "Average sentence length (words)", value: 23.5, percentile_vs_real: 54.5, percentile_vs_fake: 80.2 },
  ],
  claims: [
    {
      claim: "Joe Lieberman said in a release.",
      status: "CONSISTENT_WITH_RELIABLE",
      evidence: [
        {
          article_id: 17065,
          title: "Trump says he is close to picking new FBI director, Lieberman among top candidates",
          label: "REAL",
          similarity: 0.2876,
          snippet: "Asked if Lieberman was one of his top candidates, Trump said: He is.",
        },
      ],
    },
  ],
  explanation:
    "Verdict is SUSPICIOUS because the classifier, dataset retrieval, or style signals are uncertain or do not agree. Style classifier output: UNCERTAIN (P(real) = 0.48). Top LIME style words: Sen (-0.19), said (+0.18), elect (+0.16), Trump (-0.09), Advisor (-0.08). Retrieved dataset references: article #17065 [REAL: Trump says he is close to picking new FBI director, Lieberman among top candidates]. Limitations: this is a style-based signal trained on 2016–2017 political and world news only; informal writing and contractions can lower the REAL score, and similarity to a dataset article is not factual proof.",
  verification_checklist: [
    "Check the claim on independent fact-checking sites yourself before relying on this.",
    "Check the publication date, author credentials, and primary data before citing.",
  ],
  warnings: [],
};

function buildCustomMockResponse(text) {
  const firstSentence = text.split(/(?<=[.!?])\s+/)[0] || text.slice(0, 160);
  return {
    verdict: "SUSPICIOUS",
    signals_agree: "2 of 4",
    signals: [
      { name: "classifier", result: "UNCERTAIN (P(real) = 0.50)", leans: "neutral" },
      { name: "retrieval", result: "Mock mode cannot query the 29,940-article index", leans: "neutral" },
      { name: "style", result: "No mock style flags computed for custom input", leans: "credible" },
      { name: "domain", result: "Outside mock sample set (set VITE_USE_MOCK=false for live check)", leans: "neutral" },
    ],
    out_of_domain: true,
    max_similarity: 0.0,
    classifier: { label: "UNCERTAIN", probability: 0.5 },
    highlighted_words: [],
    style_flags: [],
    style_benchmarks: [],
    claims: [
      {
        claim: firstSentence,
        status: "NOT_IN_CORPUS",
        evidence: [],
      },
    ],
    explanation:
      "Verdict is SUSPICIOUS because mock mode is active (VITE_USE_MOCK=true) and cannot run the live TF-IDF classifier or search the 29,940-article dataset index on custom passages. Limitations: this is a style-based signal trained on 2016–2017 political and world news only; informal writing and contractions can lower the REAL score, and similarity to a dataset article is not factual proof.",
    verification_checklist: [
      "Check the claim on independent fact-checking sites yourself before relying on this.",
      "Switch VITE_USE_MOCK=false in frontend/.env with server.py running to score custom passages with the trained model.",
    ],
    warnings: [],
  };
}

export function getMockAnalysis(text) {
  const lower = text.toLowerCase();

  if (lower.includes("21st century wire asks have your shout") && lower.includes("chicago")) {
    return FAKE_TEST_RESPONSE;
  }
  if (lower.includes("rex tillerson") && lower.includes("secondary sanctions")) {
    return REAL_TEST_RESPONSE;
  }
  if (lower.includes("kt mcfarland") && lower.includes("joe lieberman")) {
    return AMBIGUOUS_TEST_RESPONSE;
  }

  return buildCustomMockResponse(text);
}
