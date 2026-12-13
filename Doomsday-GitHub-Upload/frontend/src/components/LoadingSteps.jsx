import { CheckCircleIcon } from "./Icons";
import { LOADING_STEPS } from "../services/analyzeApi";

// Step-by-step progress screen shown while analyzing a passage.
export function LoadingSteps({ activeStepIndex }) {
  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8"
    >
      <div className="flex items-center gap-3">
        <div
          className="h-6 w-6 animate-spin rounded-full border-3 border-blue-600 border-t-transparent"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Analyzing your passage...
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Running style checks, claim detection, and evidence lookup.
          </p>
        </div>
      </div>

      <ol className="mt-6 space-y-3">
        {LOADING_STEPS.map((step, index) => {
          const isDone = index < activeStepIndex;
          const isCurrent = index === activeStepIndex;

          return (
            <li
              key={step.id}
              className={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                isCurrent
                  ? "border-blue-400 bg-blue-50/80 dark:border-blue-700 dark:bg-blue-950/40"
                  : isDone
                    ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30"
                    : "border-slate-200 bg-slate-50/60 opacity-70 dark:border-slate-800 dark:bg-slate-950/40"
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <CheckCircleIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                ) : isCurrent ? (
                  <div
                    className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent dark:border-blue-400 dark:border-t-transparent"
                    aria-hidden="true"
                  />
                ) : (
                  <div
                    className="h-5 w-5 rounded-full border-2 border-slate-300 dark:border-slate-600"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {index + 1}. {step.label}
                  <span className="ml-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {isDone ? "(Done)" : isCurrent ? "(In progress)" : "(Pending)"}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {step.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
