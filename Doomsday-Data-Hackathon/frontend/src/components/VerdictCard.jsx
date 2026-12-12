import {
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
  XCircleIcon,
} from "./Icons";

// Lookup table so each verdict uses distinct color + icon + plain-English label.
const VERDICT_STYLES = {
  TRUE: {
    label: "TRUE",
    subtitle: "Retrieved sources support the key claims in this passage.",
    container:
      "border-emerald-300 bg-emerald-50/80 dark:border-emerald-800 dark:bg-emerald-950/40",
    badge: "bg-emerald-600 text-white",
    Icon: CheckCircleIcon,
  },
  FALSE: {
    label: "FALSE",
    subtitle: "Retrieved sources contradict the key claims in this passage.",
    container: "border-red-300 bg-red-50/80 dark:border-red-800 dark:bg-red-950/40",
    badge: "bg-red-600 text-white",
    Icon: XCircleIcon,
  },
  SUSPICIOUS: {
    label: "SUSPICIOUS",
    subtitle:
      "Insufficient or conflicting evidence — verify independently before trusting.",
    container:
      "border-amber-300 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/40",
    badge: "bg-amber-600 text-white",
    Icon: AlertTriangleIcon,
  },
};

const CLASSIFIER_STYLE_LABELS = {
  REAL: "Standard Journalism Style",
  FAKE: "Sensational / Clickbait Style",
};

function toPercent(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return "0%";
  const normalized = num <= 1 ? num * 100 : num;
  return `${Math.round(normalized)}%`;
}

// Displays the final verdict, overall confidence, API warnings,
// and the ML classifier clearly labeled as a style-based signal only.
export function VerdictCard({ verdict, confidence, classifier, warnings = [] }) {
  const style = VERDICT_STYLES[verdict] || VERDICT_STYLES.SUSPICIOUS;
  const VerdictIcon = style.Icon;
  const classifierLabel =
    CLASSIFIER_STYLE_LABELS[classifier?.label] || "Unclassified Writing Style";

  return (
    <section
      aria-labelledby="verdict-heading"
      className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${style.container}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p
            id="verdict-heading"
            className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
          >
            Final Fact-Check Verdict
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-lg font-extrabold tracking-wide ${style.badge}`}
            >
              <VerdictIcon className="h-6 w-6" />
              <span>{style.label}</span>
            </span>

            <span className="rounded-xl border border-slate-300 bg-white/90 px-3 py-1.5 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
              Confidence: {toPercent(confidence)}
            </span>
          </div>

          <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
            {style.subtitle}
          </p>
        </div>

        {/* Separate box for the ML classifier so it is never confused with factual proof */}
        <div className="rounded-xl border border-slate-300 bg-white/95 p-4 dark:border-slate-700 dark:bg-slate-900 sm:max-w-xs">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
            <InfoIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <span>Style-based credibility signal</span>
          </div>

          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            Writing profile: {classifierLabel} ({toPercent(classifier?.probability)})
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Evaluates 2016–2017 writing style patterns only — <strong>not factual accuracy</strong>.
            Rely on the verdict and retrieved evidence for verification.
          </p>
        </div>
      </div>

      {/* API warnings (if any) */}
      {warnings.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-white/80 p-3 dark:border-amber-700 dark:bg-slate-900/80">
          <p className="text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
            Important Notes
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
            {warnings.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
