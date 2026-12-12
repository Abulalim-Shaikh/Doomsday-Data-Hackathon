import { useState } from "react";
import { CheckCircleIcon } from "./Icons";

// Interactive checklist guiding the student on how to verify the source independently.
export function VerificationChecklist({ items = [] }) {
  const [checkedItems, setCheckedItems] = useState({});

  const toggleItem = (index) => {
    setCheckedItems((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const completedCount = items.filter((_, idx) => checkedItems[idx]).length;

  return (
    <section
      aria-labelledby="checklist-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckCircleIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h2 id="checklist-heading" className="text-base font-bold text-slate-900 dark:text-white">
            How to Verify This Yourself
          </h2>
        </div>

        {items.length > 0 && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {completedCount} of {items.length} checked
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          No verification steps returned.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {items.map((stepText, idx) => {
            const isChecked = Boolean(checkedItems[idx]);
            return (
              <li key={idx}>
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-colors ${
                    isChecked
                      ? "border-emerald-300 bg-emerald-50/70 text-slate-600 line-through dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-slate-400"
                      : "border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleItem(idx)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{stepText}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
