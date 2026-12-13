import { APP_CONFIG } from "../config/appConfig";
import { InfoIcon } from "./Icons";

// Always-visible Limitations footer covering all honesty requirements.
export function HonestyBanner() {
  return (
    <footer className="mt-8 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-4 text-xs text-slate-600 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-2">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
          <p>
            <strong>Limitations:</strong> Style-based signal trained on 2016–2017 political/world
            news only. Informal writing and contractions can lower the REAL score, and similarity to
            a dataset article is not proof of factual truth.
          </p>
        </div>

        <span className="shrink-0">{APP_CONFIG.teamLabel}</span>
      </div>
    </footer>
  );
}
