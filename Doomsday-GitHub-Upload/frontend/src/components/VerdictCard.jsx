import {
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
  XCircleIcon,
} from "./Icons";

const VERDICT_STYLES = {
  LIKELY_CREDIBLE: {
    label: "LIKELY CREDIBLE",
    subtitle: "Style classifier and dataset claim matches both align with reliable reporting patterns.",
    container:
      "border-emerald-300 bg-emerald-50/80 dark:border-emerald-800 dark:bg-emerald-950/40",
    badge: "bg-emerald-600 text-white",
    Icon: CheckCircleIcon,
  },
  LIKELY_UNRELIABLE: {
    label: "LIKELY UNRELIABLE",
    subtitle: "Style classifier and dataset claim matches both align with misinformation patterns.",
    container: "border-red-300 bg-red-50/80 dark:border-red-800 dark:bg-red-950/40",
    badge: "bg-red-600 text-white",
    Icon: XCircleIcon,
  },
  SUSPICIOUS: {
    label: "SUSPICIOUS",
    subtitle:
      "Signals disagree, sit in the uncertain band, or fall outside the training data.",
    container:
      "border-amber-300 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/40",
    badge: "bg-amber-600 text-white",
    Icon: AlertTriangleIcon,
  },
};

const CLASSIFIER_STYLE_LABELS = {
  REAL: "Standard Journalism Style",
  FAKE: "Sensational / Clickbait Style",
  UNCERTAIN: "Uncertain Writing Style",
};

const LEAN_BADGES = {
  credible: {
    text: "Leans credible",
    classes: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
    Icon: CheckCircleIcon,
  },
  unreliable: {
    text: "Leans unreliable",
    classes: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
    Icon: XCircleIcon,
  },
  neutral: {
    text: "Neutral / Caution",
    classes: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
    Icon: AlertTriangleIcon,
  },
};

function formatPercent(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return "0%";
  return `${Math.round(num * 100)}%`;
}

// Displays the final verdict, signal agreement summary, individual signals,
// dedicated out-of-domain warning, and the style-based classifier box.
export function VerdictCard({
  verdict,
  signalsAgree,
  signals = [],
  outOfDomain = false,
  maxSimilarity = 0,
  classifier,
}) {
  const style = VERDICT_STYLES[verdict] || VERDICT_STYLES.SUSPICIOUS;
  const VerdictIcon = style.Icon;
  const classifierLabel =
    CLASSIFIER_STYLE_LABELS[classifier?.label] || "Uncertain Writing Style";

  return (
    <section
      aria-labelledby="verdict-heading"
      className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${style.container}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p
            id="verdict-heading"
            className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
          >
            Credibility Assessment
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-lg font-extrabold tracking-wide ${style.badge}`}
            >
              <VerdictIcon className="h-6 w-6" />
              <span>{style.label}</span>
            </span>

            {signalsAgree && (
              <span className="rounded-xl border border-slate-300 bg-white/90 px-3 py-1.5 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                {signalsAgree} signals agree
              </span>
            )}
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200">{style.subtitle}</p>
        </div>

        {/* Separate box for the ML classifier so it is never confused with factual proof */}
        <div className="rounded-xl border border-slate-300 bg-white/95 p-4 dark:border-slate-700 dark:bg-slate-900 sm:max-w-xs">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
            <InfoIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <span>Style-based credibility signal</span>
          </div>

          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            Writing profile: {classifierLabel}
          </p>
          <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            P(real style): {formatPercent(classifier?.probability)}
          </p>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Trained on 2016–2017 political/world news style only — <strong>not factual truth</strong>.
            Informal writing and contractions can lower this score.
          </p>
        </div>
      </div>

      {/* Dedicated Out-of-Domain notice */}
      {outOfDomain && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-400 bg-white/95 p-3.5 text-sm text-amber-950 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
        >
          <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-bold">Outside my training data</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              This passage has low similarity to the 2016–2017 training corpus (max similarity{" "}
              {Number(maxSimilarity).toFixed(3)}), so the system abstains with{" "}
              <strong>SUSPICIOUS</strong> rather than guessing.
            </p>
          </div>
        </div>
      )}

      {/* Individual signal breakdown */}
      {signals.length > 0 && (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {signals.map((sig) => {
            const leanInfo = LEAN_BADGES[sig.leans] || LEAN_BADGES.neutral;
            const LeanIcon = leanInfo.Icon;
            return (
              <div
                key={sig.name}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white/90 p-3 dark:border-slate-800 dark:bg-slate-900/90"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {sig.name} signal
                  </p>
                  <p className="mt-0.5 text-xs text-slate-800 dark:text-slate-200">
                    {sig.result}
                  </p>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${leanInfo.classes}`}
                >
                  <LeanIcon className="h-3.5 w-3.5" />
                  <span>{leanInfo.text}</span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
