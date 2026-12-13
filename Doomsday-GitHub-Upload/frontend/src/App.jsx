import { useEffect, useState } from "react";
import { ErrorCard } from "./components/ErrorCard";
import { Header } from "./components/Header";
import { HonestyBanner } from "./components/HonestyBanner";
import { AlertTriangleIcon } from "./components/Icons";
import { LoadingSteps } from "./components/LoadingSteps";
import { PassageInput } from "./components/PassageInput";
import { ResultsPage } from "./components/ResultsPage";
import { APP_CONFIG } from "./config/appConfig";
import { analyzePassage, fetchBackendHealth } from "./services/analyzeApi";

// Top-level component coordinating the 3 screens:
// "input" -> "loading" -> "results" (or "error" if a request fails).
export default function App() {
  const [activeTab, setActiveTab] = useState("paste"); // "paste" | "file"
  const [text, setText] = useState("");
  const [sourceMeta, setSourceMeta] = useState(null);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [healthWarning, setHealthWarning] = useState("");

  const [view, setView] = useState("input"); // "input" | "loading" | "results" | "error"
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [submittedText, setSubmittedText] = useState("");
  const [validationError, setValidationError] = useState("");
  const [apiError, setApiError] = useState("");

  // Toggle Tailwind's "dark" class on <html>.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  // Check backend /health on startup when Live Dataset API mode is active.
  useEffect(() => {
    if (APP_CONFIG.useMock) return;

    let cancelled = false;
    fetchBackendHealth().then((health) => {
      if (cancelled) return;
      if (!health.reachable) {
        setHealthWarning(
          `Backend at ${APP_CONFIG.apiBaseUrl} is not reachable right now. Start backend/server.py before analyzing.`
        );
      } else if (!health.model_loaded || !health.index_loaded) {
        const missing = [];
        if (!health.model_loaded) missing.push("trained classifier model (train_model.py)");
        if (!health.index_loaded) missing.push("retrieval index (build_index.py)");
        setHealthWarning(
          `Backend /health reports missing: ${missing.join(" and ")}. /analyze will return HTTP 503 until built.`
        );
      } else {
        setHealthWarning("");
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAnalyze = async () => {
    setValidationError("");
    setApiError("");
    setLoadingStepIndex(0);

    try {
      const passageSnapshot = text;
      setView("loading");
      window.scrollTo({ top: 0, behavior: "smooth" });

      const response = await analyzePassage(passageSnapshot, setLoadingStepIndex);
      setSubmittedText(passageSnapshot);
      setAnalysisResult(response);
      setView("results");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      if (error.isValidationError) {
        setView("input");
        setValidationError(error.message);
        return;
      }
      setApiError(error.message || "Something went wrong while analyzing the passage.");
      setView("error");
    }
  };

  const handleFileLoaded = (extracted) => {
    setText(extracted.text);
    setValidationError("");
    setSourceMeta({
      type: "file",
      fileName: extracted.fileName,
      truncated: extracted.truncated,
      originalLength: extracted.originalLength,
    });
  };

  const handleClear = () => {
    setText("");
    setSourceMeta(null);
    setValidationError("");
    setApiError("");
    setAnalysisResult(null);
  };

  const handleBackToInput = () => {
    setApiError("");
    setView("input");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6 sm:px-6">
        {healthWarning && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
          >
            <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{healthWarning}</span>
          </div>
        )}

        {view === "input" && (
          <PassageInput
            activeTab={activeTab}
            onTabChange={(nextTab) => {
              setActiveTab(nextTab);
              setValidationError("");
            }}
            text={text}
            onTextChange={(nextText) => {
              setText(nextText);
              if (sourceMeta?.type === "file" && !nextText) {
                setSourceMeta(null);
              }
              if (validationError) setValidationError("");
            }}
            sourceMeta={sourceMeta}
            onFileLoaded={handleFileLoaded}
            onAnalyze={handleAnalyze}
            onClear={handleClear}
            errorMessage={validationError}
          />
        )}

        {view === "loading" && <LoadingSteps activeStepIndex={loadingStepIndex} />}

        {view === "results" && analysisResult && (
          <ResultsPage
            submittedText={submittedText}
            sourceMeta={sourceMeta}
            result={analysisResult}
            onBack={handleBackToInput}
          />
        )}

        {view === "error" && (
          <ErrorCard
            message={apiError}
            onRetry={handleAnalyze}
            onBack={handleBackToInput}
          />
        )}
      </main>

      <HonestyBanner />
    </div>
  );
}
