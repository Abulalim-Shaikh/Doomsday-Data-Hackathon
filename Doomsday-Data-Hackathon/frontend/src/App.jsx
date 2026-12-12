import { useEffect, useState } from "react";
import { ErrorCard } from "./components/ErrorCard";
import { Header } from "./components/Header";
import { HonestyBanner } from "./components/HonestyBanner";
import { LimitationsModal } from "./components/LimitationsModal";
import { LoadingSteps } from "./components/LoadingSteps";
import { PassageInput } from "./components/PassageInput";
import { ResultsPage } from "./components/ResultsPage";
import { analyzePassage } from "./services/analyzeApi";
import { fetchTextFromUrl } from "./services/extractApi";

// Top-level component coordinating the 3 screens:
// "input" -> "loading" -> "results" (or "error" if a request fails).
export default function App() {
  const [activeTab, setActiveTab] = useState("paste"); // "paste" | "file" | "url"
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [sourceMeta, setSourceMeta] = useState(null);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLimitationsOpen, setIsLimitationsOpen] = useState(false);

  const [view, setView] = useState("input"); // "input" | "loading" | "results" | "error"
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [submittedText, setSubmittedText] = useState("");
  const [validationError, setValidationError] = useState("");
  const [apiError, setApiError] = useState("");
  const [lastMode, setLastMode] = useState("text"); // "text" | "url"

  // Toggle Tailwind's "dark" class on <html>.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  const runAnalysisPipeline = async (passageToAnalyze, metaSnapshot) => {
    setView("loading");
    window.scrollTo({ top: 0, behavior: "smooth" });

    const response = await analyzePassage(passageToAnalyze, setLoadingStepIndex);
    setSubmittedText(passageToAnalyze);
    setSourceMeta(metaSnapshot);
    setAnalysisResult(response);
    setView("results");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAnalyze = async () => {
    setValidationError("");
    setApiError("");
    setLoadingStepIndex(0);
    setLastMode("text");

    try {
      await runAnalysisPipeline(text, sourceMeta);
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

  const handleAnalyzeUrl = async (rawUrl, shouldOpenNewTab = false) => {
    setValidationError("");
    setApiError("");
    setLoadingStepIndex(0);
    setLastMode("url");

    const trimmedUrl = rawUrl.trim();
    if (shouldOpenNewTab && trimmedUrl) {
      const targetUrl = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    }

    try {
      setView("loading");
      window.scrollTo({ top: 0, behavior: "smooth" });

      const extracted = await fetchTextFromUrl(trimmedUrl);
      const urlMeta = {
        type: "url",
        url: extracted.url,
        title: extracted.title,
        truncated: extracted.truncated,
        originalLength: extracted.original_length,
      };
      setText(extracted.text);
      await runAnalysisPipeline(extracted.text, urlMeta);
    } catch (error) {
      if (error.isValidationError) {
        setView("input");
        setValidationError(error.message);
        return;
      }
      setApiError(error.message || "Could not fetch or analyze that URL.");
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
    setUrl("");
    setSourceMeta(null);
    setValidationError("");
    setApiError("");
    setAnalysisResult(null);
  };

  const handleSelectExample = (exampleText) => {
    setText(exampleText);
    setSourceMeta(null);
    setValidationError("");
  };

  const handleBackToInput = () => {
    setApiError("");
    setView("input");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRetry = () => {
    if (lastMode === "url") {
      handleAnalyzeUrl(url, false);
      return;
    }
    handleAnalyze();
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
        onOpenLimitations={() => setIsLimitationsOpen(true)}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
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
            url={url}
            onUrlChange={(nextUrl) => {
              setUrl(nextUrl);
              if (validationError) setValidationError("");
            }}
            sourceMeta={sourceMeta}
            onFileLoaded={handleFileLoaded}
            onAnalyze={handleAnalyze}
            onAnalyzeUrl={handleAnalyzeUrl}
            onClear={handleClear}
            onSelectExample={handleSelectExample}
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
            onRetry={handleRetry}
            onBack={handleBackToInput}
          />
        )}
      </main>

      <HonestyBanner onOpenLimitations={() => setIsLimitationsOpen(true)} />

      <LimitationsModal
        isOpen={isLimitationsOpen}
        onClose={() => setIsLimitationsOpen(false)}
      />
    </div>
  );
}
