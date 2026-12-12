import { ArrowLeftIcon, ExternalLinkIcon, FileTextIcon, LinkIcon } from "./Icons";
import { VerdictCard } from "./VerdictCard";
import { ExplanationSection } from "./ExplanationSection";
import { ClaimsEvidencePanel } from "./ClaimsEvidencePanel";
import { HighlightedText } from "./HighlightedText";
import { StyleFlagsPanel } from "./StyleFlagsPanel";
import { VerificationChecklist } from "./VerificationChecklist";

// Dedicated Results screen shown after clicking Analyze Passage or Fetch & Analyze URL.
export function ResultsPage({ submittedText, sourceMeta, result, onBack }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <ArrowLeftIcon />
          <span>Check Another Passage</span>
        </button>

        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Review the verdict, evidence links, and word highlights below
        </span>
      </div>

      {/* Show source origin when text was extracted from a file or URL */}
      {sourceMeta?.type === "url" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-950 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          <div className="flex items-center gap-2 min-w-0">
            <LinkIcon className="h-4 w-4 shrink-0" />
            <span className="truncate">
              <strong>Analyzed URL:</strong> {sourceMeta.title || sourceMeta.url}
              {sourceMeta.truncated ? " (trimmed to first 10,000 characters)" : ""}
            </span>
          </div>
          <a
            href={sourceMeta.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-semibold underline hover:text-blue-700 dark:hover:text-blue-100"
          >
            <span>Open original page</span>
            <ExternalLinkIcon />
          </a>
        </div>
      )}

      {sourceMeta?.type === "file" && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <FileTextIcon className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
          <span>
            <strong>Analyzed Document:</strong> {sourceMeta.fileName}
            {sourceMeta.truncated ? " (trimmed to first 10,000 characters)" : ""}
          </span>
        </div>
      )}

      <VerdictCard
        verdict={result.verdict}
        confidence={result.confidence}
        classifier={result.classifier}
        warnings={result.warnings}
      />

      <ExplanationSection explanation={result.explanation} claims={result.claims} />

      <ClaimsEvidencePanel claims={result.claims} />

      <HighlightedText
        text={submittedText}
        highlightedWords={result.highlighted_words}
      />

      <StyleFlagsPanel flags={result.style_flags} />

      <VerificationChecklist items={result.verification_checklist} />
    </div>
  );
}
