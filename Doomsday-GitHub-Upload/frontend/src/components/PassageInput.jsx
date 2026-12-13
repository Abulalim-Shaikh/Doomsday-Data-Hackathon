import { useRef, useState } from "react";
import { APP_CONFIG } from "../config/appConfig";
import { ALLOWED_FILE_EXTENSIONS, extractTextFromFile } from "../services/fileExtractor";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  FileTextIcon,
  UploadIcon,
} from "./Icons";

// Handles both input modes:
// 1) Paste Text
// 2) Upload File (.txt, .pdf, .doc, .docx)
export function PassageInput({
  activeTab,
  onTabChange,
  text,
  onTextChange,
  sourceMeta,
  onFileLoaded,
  onAnalyze,
  onClear,
  errorMessage,
}) {
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [fileError, setFileError] = useState("");
  const fileInputRef = useRef(null);

  const charCount = text.length;
  const isOverLimit = charCount > APP_CONFIG.maxCharacters;
  const combinedError = fileError || errorMessage;

  const handleFileSelected = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileError("");
    setIsReadingFile(true);

    try {
      const extracted = await extractTextFromFile(file);
      onFileLoaded(extracted);
    } catch (err) {
      setFileError(err.message || "Could not read that file.");
    } finally {
      setIsReadingFile(false);
      // Reset input so re-selecting the same file still triggers onChange.
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleTextSubmit = (event) => {
    event.preventDefault();
    setFileError("");
    onAnalyze();
  };

  return (
    <section
      aria-labelledby="input-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div>
        <h2 id="input-heading" className="text-base font-semibold text-slate-900 dark:text-white">
          Add an article or document to analyze
        </h2>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          Paste a passage or upload a .txt / .pdf / .doc / .docx file.
        </p>
      </div>

      {/* Mode switcher tabs */}
      <div
        role="tablist"
        aria-label="Input method"
        className="mt-4 inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "paste"}
          onClick={() => {
            setFileError("");
            onTabChange("paste");
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === "paste"
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <FileTextIcon />
          <span>Paste Text</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "file"}
          onClick={() => {
            setFileError("");
            onTabChange("file");
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === "file"
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <UploadIcon className="h-4 w-4" />
          <span>Upload File</span>
        </button>
      </div>

      {/* File Upload (.txt, .pdf, .doc, .docx only) */}
      {activeTab === "file" && (
        <div className="mt-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center dark:border-slate-700 dark:bg-slate-950/60">
          <UploadIcon className="mx-auto h-7 w-7 text-blue-600 dark:text-blue-400" />
          <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
            Choose a document to extract text
          </p>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Accepted formats only: <strong>{ALLOWED_FILE_EXTENSIONS.join(", ")}</strong> (max 10 MB)
          </p>

          <input
            ref={fileInputRef}
            id="document-upload"
            type="file"
            accept=".txt,.pdf,.doc,.docx"
            onChange={handleFileSelected}
            className="sr-only"
          />

          <label
            htmlFor="document-upload"
            className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <UploadIcon className="h-4 w-4" />
            <span>{isReadingFile ? "Reading file..." : "Select File"}</span>
          </label>
        </div>
      )}

      {/* Textarea + Analyze/Clear */}
      <form onSubmit={handleTextSubmit} className="mt-4">
        {sourceMeta?.type === "file" && (
          <div className="mb-3 flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Loaded text from <strong>{sourceMeta.fileName}</strong>
              {sourceMeta.truncated
                ? ` (trimmed to ${APP_CONFIG.maxCharacters.toLocaleString()} of ${sourceMeta.originalLength.toLocaleString()} characters).`
                : "."}{" "}
              Review below and click <strong>Analyze Passage</strong>.
            </p>
          </div>
        )}

        <label htmlFor="passage-textarea" className="sr-only">
          Passage text to analyze
        </label>
        <textarea
          id="passage-textarea"
          rows={7}
          value={text}
          onChange={(e) => {
            setFileError("");
            onTextChange(e.target.value);
          }}
          placeholder={
            activeTab === "file"
              ? "Text extracted from your uploaded document will appear here..."
              : "Paste a news paragraph, blog excerpt, or study claim here..."
          }
          className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        <div className="mt-2 flex items-center text-xs">
          <span
            className={
              isOverLimit
                ? "font-semibold text-red-700 dark:text-red-400"
                : "text-slate-500 dark:text-slate-400"
            }
          >
            {charCount.toLocaleString()} / {APP_CONFIG.maxCharacters.toLocaleString()} characters
            {isOverLimit ? " (Over limit)" : ""}
          </span>
        </div>

        {combinedError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{combinedError}</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isReadingFile}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
          >
            Analyze Passage
          </button>

          <button
            type="button"
            onClick={() => {
              setFileError("");
              onClear();
            }}
            disabled={!text}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Clear
          </button>
        </div>
      </form>
    </section>
  );
}
