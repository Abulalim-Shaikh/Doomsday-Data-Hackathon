import { APP_CONFIG } from "../config/appConfig";
import { getMockAnalysis } from "../data/mockResponses";

// Progress steps displayed while analyzing a passage against the dataset and model.
export const LOADING_STEPS = [
  {
    id: "classify",
    label: "Classifying writing style",
    detail: "Scoring writing tone and computing deterministic LIME word weights...",
  },
  {
    id: "compare",
    label: "Comparing with the dataset",
    detail: "Checking domain similarity and benchmarking against 2016–2017 news distributions...",
  },
  {
    id: "claims",
    label: "Checking claims against reference articles",
    detail: "Matching extracted claims against REAL and FAKE training articles...",
  },
  {
    id: "explain",
    label: "Writing explanation",
    detail: "Summarizing tool outputs, limitations, and student verification steps...",
  },
];

// Validates input before sending any request.
export function validatePassageInput(rawText) {
  const trimmed = rawText.trim();

  if (!trimmed) {
    return "Please paste an article or passage before clicking Analyze.";
  }

  if (trimmed.length > APP_CONFIG.maxCharacters) {
    return `Your passage is ${trimmed.length.toLocaleString()} characters. Please keep it under ${APP_CONFIG.maxCharacters.toLocaleString()} characters.`;
  }

  return null;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Checks backend readiness via GET /health when running in live mode.
export async function fetchBackendHealth() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`${APP_CONFIG.apiBaseUrl}/health`, {
      signal: controller.signal,
    });
    if (!response.ok) {
      return { reachable: false, model_loaded: false, index_loaded: false };
    }
    const data = await response.json();
    return { reachable: true, ...data };
  } catch {
    return { reachable: false, model_loaded: false, index_loaded: false };
  } finally {
    clearTimeout(timeoutId);
  }
}

// Calls either the local mock layer (VITE_USE_MOCK=true) or the backend POST /analyze endpoint.
export async function analyzePassage(rawText, onStepChange) {
  const validationError = validatePassageInput(rawText);
  if (validationError) {
    const error = new Error(validationError);
    error.isValidationError = true;
    throw error;
  }

  const trimmed = rawText.trim();

  if (APP_CONFIG.useMock) {
    for (let stepIndex = 0; stepIndex < LOADING_STEPS.length; stepIndex += 1) {
      onStepChange?.(stepIndex);
      await wait(280);
    }
    return getMockAnalysis(trimmed);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), APP_CONFIG.requestTimeoutMs);

  let stepIndex = 0;
  onStepChange?.(0);
  const progressTimer = setInterval(() => {
    stepIndex = Math.min(stepIndex + 1, LOADING_STEPS.length - 1);
    onStepChange?.(stepIndex);
  }, 600);

  try {
    const response = await fetch(`${APP_CONFIG.apiBaseUrl}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: trimmed }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = `Backend returned status ${response.status}.`;
      try {
        const errorBody = await response.json();
        if (errorBody?.detail) detail = errorBody.detail;
      } catch {
        // Ignore JSON parse failure on error responses and keep status message.
      }
      if (response.status === 503) {
        detail = `Model or retrieval index unavailable (503): ${detail}`;
      }
      throw new Error(detail);
    }

    const data = await response.json();
    onStepChange?.(LOADING_STEPS.length - 1);
    return data;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(
        `Request timed out after ${APP_CONFIG.requestTimeoutMs / 1000} seconds. Please try again.`
      );
    }
    if (err instanceof TypeError) {
      throw new Error(
        `Could not connect to the backend at ${APP_CONFIG.apiBaseUrl}. Start backend/server.py first (or set VITE_USE_MOCK=true in frontend/.env).`
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    clearInterval(progressTimer);
  }
}
