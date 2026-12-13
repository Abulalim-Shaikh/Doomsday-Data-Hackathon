import { AlertTriangleIcon, ArrowLeftIcon } from "./Icons";

// Friendly error view when the backend is unreachable, times out, or returns an error.
export function ErrorCard({ message, onRetry, onBack }) {
  return (
    <section
      role="alert"
      className="mx-auto max-w-2xl rounded-2xl border border-red-300 bg-white p-6 shadow-sm dark:border-red-800 dark:bg-slate-900 sm:p-8"
    >
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-red-100 p-2.5 text-red-700 dark:bg-red-950 dark:text-red-300">
          <AlertTriangleIcon className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Could not finish analyzing passage
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {message}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Try Again
        </button>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ArrowLeftIcon />
          <span>Back to Passage</span>
        </button>
      </div>
    </section>
  );
}
