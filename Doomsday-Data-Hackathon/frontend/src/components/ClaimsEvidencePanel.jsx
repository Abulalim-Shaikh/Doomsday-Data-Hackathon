import { useState } from "react";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  XCircleIcon,
} from "./Icons";

const CLAIM_STATUS_MAP = {
  SUPPORTED: {
    label: "SUPPORTED",
    badge: "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800",
    Icon: CheckCircleIcon,
  },
  CONTRADICTED: {
    label: "CONTRADICTED",
    badge: "bg-red-100 text-red-900 border-red-300 dark:bg-red-950 dark:text-red-200 dark:border-red-800",
    Icon: XCircleIcon,
  },
  UNVERIFIED: {
    label: "UNVERIFIED",
    badge: "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800",
    Icon: AlertTriangleIcon,
  },
};

// Expandable source card showing title, publisher/source, link, and expandable snippet.
function SourceCard({ item }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
            {item.source}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
            {item.title}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:text-blue-300"
            >
              <span>Open Source</span>
              <ExternalLinkIcon />
            </a>
          )}

          <button
            type="button"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span>{isExpanded ? "Hide snippet" : "Read snippet"}</span>
            <ChevronDownIcon
              className={`h-3.5 w-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {isExpanded && item.snippet && (
        <p className="mt-3 border-t border-slate-200 pt-2.5 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
          {item.snippet}
        </p>
      )}
    </div>
  );
}

// Displays extracted claims along with their verification status and expandable evidence cards.
export function ClaimsEvidencePanel({ claims = [] }) {
  return (
    <section
      aria-labelledby="claims-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="claims-heading" className="text-base font-bold text-slate-900 dark:text-white">
          Claims &amp; Retrieved Evidence
        </h2>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {claims.length} {claims.length === 1 ? "claim" : "claims"}
        </span>
      </div>

      {claims.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          No specific factual claims were extracted from this passage.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {claims.map((claimItem, idx) => {
            const statusStyle =
              CLAIM_STATUS_MAP[claimItem.status] || CLAIM_STATUS_MAP.UNVERIFIED;
            const StatusIcon = statusStyle.Icon;
            const evidenceList = claimItem.evidence || [];

            return (
              <article
                key={idx}
                className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white sm:flex-1">
                    Claim {idx + 1}: &ldquo;{claimItem.claim}&rdquo;
                  </h3>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${statusStyle.badge}`}
                  >
                    <StatusIcon className="h-4 w-4" />
                    <span>{statusStyle.label}</span>
                  </span>
                </div>

                {evidenceList.length === 0 ? (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-400">
                    No retrieved sources found for this claim — treated as unverified.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {evidenceList.map((sourceItem, sIdx) => (
                      <SourceCard key={`${sourceItem.url}-${sIdx}`} item={sourceItem} />
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
