import { useState } from "react";

// Splits punctuation around a word token so "BREAKING:" still matches "breaking".
function splitToken(token) {
  const match = token.match(/^([^A-Za-z0-9]*)([A-Za-z0-9'-]+)([^A-Za-z0-9]*)$/);
  if (!match) {
    return { prefix: "", core: token, suffix: "" };
  }
  return { prefix: match[1], core: match[2], suffix: match[3] };
}

// Displays the original passage with LIME word weights, accessible legend,
// and hover/focus/click weight tooltips.
export function HighlightedText({ text, highlightedWords = [] }) {
  const [activeIndex, setActiveIndex] = useState(null);

  // Build lowercase word -> weight lookup map.
  const weightMap = new Map();
  highlightedWords.forEach((item) => {
    if (item?.word) {
      weightMap.set(item.word.toLowerCase(), Number(item.weight) || 0);
    }
  });

  // Preserve whitespace when splitting so paragraph formatting stays natural.
  const tokens = text.split(/(\s+)/);

  return (
    <section
      aria-labelledby="lime-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="lime-heading" className="text-base font-bold text-slate-900 dark:text-white">
            Word-Level Style Highlights (LIME)
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Hover, click, or focus any highlighted word to see how much it pushed the style score.
          </p>
        </div>

        {/* Legend pairing symbols + underline style + colors */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            <span className="font-bold">+</span>
            <span className="underline decoration-solid">Toward REAL style</span>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
            <span className="font-bold">&minus;</span>
            <span className="underline decoration-dashed">Toward FAKE style</span>
          </span>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-8 text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
        {tokens.map((token, idx) => {
          if (/^\s+$/.test(token)) {
            return <span key={idx}>{token}</span>;
          }

          const { prefix, core, suffix } = splitToken(token);
          const weight = weightMap.get(core.toLowerCase());

          if (weight === undefined) {
            return <span key={idx}>{token}</span>;
          }

          const isPositive = weight >= 0;
          const formattedWeight = `${isPositive ? "+" : ""}${weight.toFixed(2)}`;
          const directionText = isPositive ? "toward REAL style" : "toward FAKE style";
          const isOpen = activeIndex === idx;

          return (
            <span key={idx}>
              {prefix}
              <span
                role="button"
                tabIndex={0}
                aria-label={`${core}: weight ${formattedWeight} (${directionText})`}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(idx)}
                onBlur={() => setActiveIndex(null)}
                onClick={() => setActiveIndex(isOpen ? null : idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIndex(isOpen ? null : idx);
                  }
                }}
                className={`relative inline-flex cursor-help items-center gap-0.5 rounded px-1 py-0.5 font-semibold underline-offset-4 ${
                  isPositive
                    ? "bg-emerald-100 text-emerald-950 underline decoration-emerald-600 decoration-solid dark:bg-emerald-900/60 dark:text-emerald-100"
                    : "bg-rose-100 text-rose-950 underline decoration-rose-600 decoration-dashed dark:bg-rose-900/60 dark:text-rose-100"
                }`}
              >
                <span className="text-[11px] font-bold" aria-hidden="true">
                  {isPositive ? "+" : "−"}
                </span>
                <span>{core}</span>

                {isOpen && (
                  <span
                    role="tooltip"
                    className="absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
                  >
                    Weight: {formattedWeight} ({directionText})
                  </span>
                )}
              </span>
              {suffix}
            </span>
          );
        })}
      </div>

      {highlightedWords.length === 0 && (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          No strongly weighted words returned for this passage.
        </p>
      )}
    </section>
  );
}
