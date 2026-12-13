// Displays dataset-calibrated style benchmarks as percentile bars
// comparing the submitted passage against REAL and FAKE training articles.
export function StyleBenchmarksPanel({ benchmarks = [] }) {
  return (
    <section
      aria-labelledby="benchmarks-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div>
        <h2 id="benchmarks-heading" className="text-base font-bold text-slate-900 dark:text-white">
          Style Benchmarks vs. Training Dataset
        </h2>
        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
          Shows where your passage falls compared to reliable (REAL) and fake-news (FAKE) articles
          from the 2016–2017 training split.
        </p>
      </div>

      {benchmarks.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          No style benchmarks available.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {benchmarks.map((item) => {
            const realPct = Math.min(100, Math.max(0, Number(item.percentile_vs_real) || 0));
            const fakePct = Math.min(100, Math.max(0, Number(item.percentile_vs_fake) || 0));

            return (
              <div
                key={item.metric}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.metric}
                  </p>
                  <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-slate-800 shadow-xs dark:bg-slate-800 dark:text-slate-100">
                    {item.value}
                  </span>
                </div>

                <div className="mt-3 space-y-2.5 text-xs">
                  <div>
                    <div className="flex justify-between text-slate-700 dark:text-slate-300">
                      <span>Higher than {realPct.toFixed(0)}% of REAL articles</span>
                      <span className="font-semibold">{realPct.toFixed(0)}th pct</span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`${item.metric} percentile versus REAL articles`}
                      aria-valuenow={Math.round(realPct)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                    >
                      <div
                        className="h-full rounded-full bg-blue-600 dark:bg-blue-400"
                        style={{ width: `${realPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-700 dark:text-slate-300">
                      <span>Higher than {fakePct.toFixed(0)}% of FAKE articles</span>
                      <span className="font-semibold">{fakePct.toFixed(0)}th pct</span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`${item.metric} percentile versus FAKE articles`}
                      aria-valuenow={Math.round(fakePct)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                    >
                      <div
                        className="h-full rounded-full bg-amber-500 dark:bg-amber-400"
                        style={{ width: `${fakePct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
