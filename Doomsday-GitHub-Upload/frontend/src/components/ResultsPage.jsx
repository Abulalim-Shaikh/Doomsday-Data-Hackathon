import { ArrowLeftIcon, FileTextIcon } from "./Icons";
import { VerdictCard } from "./VerdictCard";
import { ExplanationSection } from "./ExplanationSection";
import { ClaimsEvidencePanel } from "./ClaimsEvidencePanel";
import { HighlightedText } from "./HighlightedText";
import { StyleFlagsPanel } from "./StyleFlagsPanel";
import { StyleBenchmarksPanel } from "./StyleBenchmarksPanel";
import { VerificationChecklist } from "./VerificationChecklist";

// Dedicated Results screen shown after clicking Analyze Passage.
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
          Review the signals, dataset matches, and word highlights below
        </span>
      </div>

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
        signalsAgree={result.signals_agree}
        signals={result.signals}
        outOfDomain={result.out_of_domain}
        maxSimilarity={result.max_similarity}
        classifier={result.classifier}
      />

      <ExplanationSection explanation={result.explanation} claims={result.claims} />

      <ClaimsEvidencePanel claims={result.claims} />

      <HighlightedText
        text={submittedText}
        highlightedWords={result.highlighted_words}
      />

      <StyleFlagsPanel flags={result.style_flags} />

      <StyleBenchmarksPanel benchmarks={result.style_benchmarks} />

      <VerificationChecklist items={result.verification_checklist} />
    </div>
  );
}
