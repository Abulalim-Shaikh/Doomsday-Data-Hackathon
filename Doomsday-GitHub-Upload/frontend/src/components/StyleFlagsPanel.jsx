import { CheckCircleIcon, FlagIcon } from "./Icons";

// Human-readable titles for each rule-based flag type.
const FLAG_LABELS = {
  all_caps: "ALL-CAPS Shouting",
  loaded_language: "Loaded / Emotional Language",
  missing_attribution: "Missing or Vague Attribution",
  absolute_claim: "Absolute / Extreme Claim",
  clickbait: "Clickbait / Share Pressure",
};

// Lists style red flags spotted by rule-based research-literacy checks.
export function StyleFlagsPanel({ flags = [] }) {
  return (
    <section
      aria-labelledby="flags-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlagIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <h2 id="flags-heading" className="text-base font-bold text-slate-900 dark:text-white">
            Research-Literacy Flags
          </h2>
        </div>

        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {flags.length} {flags.length === 1 ? "flag" : "flags"}
        </span>
      </div>

      {flags.length === 0 ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
          <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            No clickbait, all-caps, or vague-attribution red flags were spotted. Still verify the
            claims and sources below!
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {flags.map((flag, idx) => (
            <li
              key={`${flag.type}-${idx}`}
              className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900 dark:bg-amber-950/30"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-200/80 px-2.5 py-0.5 text-xs font-bold text-amber-950 dark:bg-amber-900 dark:text-amber-100">
                  <FlagIcon className="h-3.5 w-3.5" />
                  <span>{FLAG_LABELS[flag.type] || flag.type}</span>
                </span>
              </div>

              {flag.excerpt && (
                <blockquote className="mt-2 border-l-2 border-amber-400 pl-3 text-xs italic text-slate-700 dark:border-amber-700 dark:text-slate-300">
                  &ldquo;{flag.excerpt}&rdquo;
                </blockquote>
              )}

              <p className="mt-2 text-sm text-slate-800 dark:text-slate-200">
                {flag.explanation}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
