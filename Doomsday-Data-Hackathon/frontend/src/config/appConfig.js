// Central configuration for the app.
// Keeping settings in one file makes it easy to change names, limits,
// or backend settings without editing individual UI components.

export const APP_CONFIG = {
  appName: "ClaimLens",
  tagline: "Check study passages for style bias, unsupported assertions, and verifiable sources.",
  teamLabel: "Team The Daemons (TEAM26) · TRIGON 2.0",

  // Input & network safety limits
  maxCharacters: 10000,
  requestTimeoutMs: 30000,

  // Read environment variables from Vite (.env).
  // Mock mode stays enabled by default unless VITE_USE_MOCK is explicitly "false".
  useMock: import.meta.env.VITE_USE_MOCK !== "false",
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/$/, ""),
};
