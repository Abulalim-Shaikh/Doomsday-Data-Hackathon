import { CheckCircleIcon, XCircleIcon } from "./Icons";

// Plain-English template explanation grounded solely in tool outputs and retrieved dataset IDs.
export function ExplanationSection({ explanation, claims = [] }) {
  const uniqueHits = [];
  const seenIds = new Set();

  claims.forEach((claim) => {
    (claim.evidence || []).forEach((item) => {
      if (item.article_id !== undefined && !seenIds.has(item.article_id)) {
        seenIds.add(item.article_id);
        uniqueHits.push(item);
      }
    });
  });

  return (
    <section
      aria-labelledby="explanation-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <h2 id="explanation-heading" className="text-base font-bold text-slate-900 dark:text-white">
        Why This Verdict
      </h2>

      <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
        {explanation || "No explanation was returned for this passage."}
      </p>

      {uniqueHits.length > 0 && (
        <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Dataset Articles Cited Above
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {uniqueHits.map((hit) => {
              const isReal = hit.label === "REAL";
              return (
                <span
                  key={hit.article_id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {isReal ? (
                    <CheckCircleIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircleIcon className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                  )}
                  <span>
                    #{hit.article_id} ({hit.label}): {hit.title}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
