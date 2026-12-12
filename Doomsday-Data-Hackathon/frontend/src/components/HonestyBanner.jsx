import { APP_CONFIG } from "../config/appConfig";
import { InfoIcon } from "./Icons";

// Visible bottom reminder so limitations are always present on the page,
// even if a student does not click the modal button in the header.
export function HonestyBanner({ onOpenLimitations }) {
  return (
    <footer className="mt-8 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-4 text-xs text-slate-600 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-2">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
          <p>
            <strong>Study Aid Notice:</strong> Classifier scores reflect 2016–2017 writing style,
            not factual truth. Always inspect linked sources before trusting a claim.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span>{APP_CONFIG.teamLabel}</span>
          <button
            type="button"
            onClick={onOpenLimitations}
            className="font-semibold text-blue-600 underline hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Read full limitations
          </button>
        </div>
      </div>
    </footer>
  );
}
