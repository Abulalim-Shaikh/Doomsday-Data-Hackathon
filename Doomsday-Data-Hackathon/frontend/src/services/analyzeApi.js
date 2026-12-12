import { APP_CONFIG } from "../config/appConfig";
import { getMockAnalysis } from "../data/mockResponses";

// Progress steps displayed while the agent analyzes a passage.
export const LOADING_STEPS = [
  {
    id: "classify",
    label: "Classifying writing style",
    detail: "Checking tone patterns and word weights (style signal only)...",
  },
  {
    id: "claims",
    label: "Finding claims & literacy flags",
    detail: "Scanning for unsupported assertions, absolutes, and clickbait...",
  },
  {
    id: "search",
    label: "Searching sources",
    detail: "Checking web and fact-check evidence for each claim...",
  },
  {
    id: "explain",
    label: "Writing grounded explanation",
    detail: "Summarizing findings and building your verification checklist...",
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

// Calls either the local mock layer (VITE_USE_MOCK=true) or the backend POST /analyze endpoint.
export async function analyzePassage(rawText, onStepChange) {
  const validationError = validatePassageInput(rawText);
  if (validationError) {
    const error = new Error(validationError);
    error.isValidationError = true;
    throw error;
  }

  const trimmed = rawText.trim();

  // Mock mode: walk smoothly through the 4 loading steps so students see the workflow.
  if (APP_CONFIG.useMock) {
    for (let stepIndex = 0; stepIndex < LOADING_STEPS.length; stepIndex += 1) {
      onStepChange?.(stepIndex);
      await wait(320);
    }
    return getMockAnalysis(trimmed);
  }

  // Real/Dummy Backend mode: POST { "text": "..." } with a timeout guard.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), APP_CONFIG.requestTimeoutMs);

  let stepIndex = 0;
  onStepChange?.(0);
  const progressTimer = setInterval(() => {
    stepIndex = Math.min(stepIndex + 1, LOADING_STEPS.length - 1);
    onStepChange?.(stepIndex);
  }, 800);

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
      throw new Error(detail);
    }

    const data = await response.json();
    onStepChange?.(LOADING_STEPS.length - 1);
    return data;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(
        `Request timed out after ${APP_CONFIG.requestTimeoutMs / 1000} seconds. The backend may be busy—please try again.`
      );
    }
    if (err instanceof TypeError) {
      throw new Error(
        `Could not connect to the backend at ${APP_CONFIG.apiBaseUrl}. Start backend/server.py (or set VITE_USE_MOCK=true in frontend/.env).`
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    clearInterval(progressTimer);
  }
}
