import { useEffect } from "react";
import { CloseIcon, InfoIcon } from "./Icons";

// Modal dialog explaining what the system can and cannot do.
// Honesty constraints require making these limitations clearly visible to students.
export function LimitationsModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="limitations-title"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <InfoIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h2 id="limitations-title" className="text-lg font-bold text-slate-900 dark:text-white">
              About &amp; Important Limitations
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close limitations dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="font-semibold text-slate-900 dark:text-white">
              1. Classifier checks writing style, NOT factual truth
            </p>
            <p className="mt-1">
              The ML model was trained on the ISOT Fake/Real news dataset (~37k articles from
              2016–2017). It mostly learns writing tone and publisher patterns, so its score is
              always shown as a <strong>Style-based credibility signal</strong>, never proof.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="font-semibold text-slate-900 dark:text-white">
              2. Missing evidence means SUSPICIOUS, never a guess
            </p>
            <p className="mt-1">
              If web search and fact-check tools cannot find enough reliable evidence—or if sources
              disagree—the assistant marks the passage as <strong>SUSPICIOUS</strong>.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="font-semibold text-slate-900 dark:text-white">
              3. Explanations cite only retrieved sources
            </p>
            <p className="mt-1">
              Every cited claim links directly to the retrieved source cards so you can inspect
              original reporting and dates yourself.
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
