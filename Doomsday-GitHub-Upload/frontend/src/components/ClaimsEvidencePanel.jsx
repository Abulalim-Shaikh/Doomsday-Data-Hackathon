import { useState } from "react";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  XCircleIcon,
} from "./Icons";

const CLAIM_STATUS_MAP = {
  CONSISTENT_WITH_RELIABLE: {
    label: "CONSISTENT WITH RELIABLE",
    badge:
      "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800",
    Icon: CheckCircleIcon,
  },
  MATCHES_KNOWN_MISINFO: {
    label: "MATCHES KNOWN MISINFO",
    badge:
      "bg-red-100 text-red-900 border-red-300 dark:bg-red-950 dark:text-red-200 dark:border-red-800",
    Icon: XCircleIcon,
  },
  MIXED: {
    label: "MIXED MATCHES",
    badge:
      "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800",
    Icon: AlertTriangleIcon,
  },
  NOT_IN_CORPUS: {
    label: "NOT IN CORPUS",
    badge:
      "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
    Icon: AlertTriangleIcon,
  },
};

const ARTICLE_LABEL_BADGES = {
  REAL: {
    text: "REAL",
    classes: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
    Icon: CheckCircleIcon,
  },
  FAKE: {
    text: "FAKE",
    classes: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
    Icon: XCircleIcon,
  },
};

// Expandable dataset reference card (title, REAL/FAKE badge, similarity, snippet — no URLs).
function DatasetHitCard({ item }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const labelInfo = ARTICLE_LABEL_BADGES[item.label] || ARTICLE_LABEL_BADGES.FAKE;
  const LabelIcon = labelInfo.Icon;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${labelInfo.classes}`}
            >
              <LabelIcon className="h-3.5 w-3.5" />
              <span>{labelInfo.text}</span>
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Dataset ID #{item.article_id} · Similarity: {Number(item.similarity).toFixed(3)}
            </span>
          </div>

          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            {item.title || "Untitled dataset article"}
          </p>
        </div>

        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((prev) => !prev)}
          className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <span>{isExpanded ? "Hide snippet" : "Read snippet"}</span>
          <ChevronDownIcon
            className={`h-3.5 w-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {isExpanded && item.snippet && (
        <p className="mt-3 border-t border-slate-200 pt-2.5 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
          {item.snippet}
        </p>
      )}
    </div>
  );
}

// Displays extracted claims along with dataset matches from the 80% training index.
export function ClaimsEvidencePanel({ claims = [] }) {
  return (
    <section
      aria-labelledby="claims-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="claims-heading" className="text-base font-bold text-slate-900 dark:text-white">
            Evidence from the Training Dataset
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Similarity to a reliable dataset article shows topic coverage in 2016–2017 reporting — it
            does not verify facts independently.
          </p>
        </div>

        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {claims.length} {claims.length === 1 ? "claim" : "claims"}
        </span>
      </div>

      {claims.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          No candidate claim sentences were extracted from this passage.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {claims.map((claimItem, idx) => {
            const statusStyle =
              CLAIM_STATUS_MAP[claimItem.status] || CLAIM_STATUS_MAP.NOT_IN_CORPUS;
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
                    No training articles matched above the similarity threshold for this claim.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {evidenceList.map((hitItem, sIdx) => (
                      <DatasetHitCard key={`${hitItem.article_id}-${sIdx}`} item={hitItem} />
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
