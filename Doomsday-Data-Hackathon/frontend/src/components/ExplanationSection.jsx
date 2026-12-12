import { ExternalLinkIcon } from "./Icons";

// Plain-English explanation section, paired with links to retrieved sources only.
export function ExplanationSection({ explanation, claims = [] }) {
  // Collect unique sources from the API claims so every citation stays grounded.
  const uniqueSources = [];
  const seenUrls = new Set();

  claims.forEach((claim) => {
    (claim.evidence || []).forEach((item) => {
      if (item.url && !seenUrls.has(item.url)) {
        seenUrls.add(item.url);
        uniqueSources.push(item);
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

      {uniqueSources.length > 0 && (
        <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Retrieved Sources Referenced
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {uniqueSources.map((src, idx) => (
              <a
                key={`${src.url}-${idx}`}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:border-blue-400 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700"
              >
                <span>{src.source || src.title}</span>
                <ExternalLinkIcon />
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
