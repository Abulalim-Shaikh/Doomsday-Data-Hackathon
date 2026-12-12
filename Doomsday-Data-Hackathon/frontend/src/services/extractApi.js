import { APP_CONFIG } from "../config/appConfig";

const URL_TIMEOUT_MS = 15000;

// Calls the backend POST /extract-url endpoint because browsers block
// frontend JavaScript from directly reading external websites (CORS).
export async function fetchTextFromUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    const err = new Error("Please enter an article URL first (e.g., https://example.com/article).");
    err.isValidationError = true;
    throw err;
  }

  if (trimmed.includes("://") && !/^https?:\/\//i.test(trimmed)) {
    const err = new Error("Only http:// and https:// website URLs are supported.");
    err.isValidationError = true;
    throw err;
  }

  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    new URL(normalized);
  } catch {
    const err = new Error("That does not look like a valid website URL.");
    err.isValidationError = true;
    throw err;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), URL_TIMEOUT_MS);

  try {
    const response = await fetch(`${APP_CONFIG.apiBaseUrl}/extract-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: normalized }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data?.detail || `Could not read URL (backend returned status ${response.status}).`
      );
    }

    return data;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Reading that URL timed out. Try copying and pasting the text directly.");
    }
    if (err instanceof TypeError) {
      throw new Error(
        `Could not connect to the backend at ${APP_CONFIG.apiBaseUrl} to fetch that URL. Start backend/server.py first, or paste the article text directly.`
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
