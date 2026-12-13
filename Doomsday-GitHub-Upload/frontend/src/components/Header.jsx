import { APP_CONFIG } from "../config/appConfig";
import { AlertTriangleIcon, MoonIcon, ShieldCheckIcon, SunIcon } from "./Icons";

// Top bar displaying the project name, a visible MOCK DATA ribbon when mocking, and theme toggle.
export function Header({ isDarkMode, onToggleDarkMode }) {
  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {APP_CONFIG.useMock && (
        <div className="border-b border-amber-300 bg-amber-100 px-4 py-1.5 text-center text-xs font-bold tracking-wide text-amber-950 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-200">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangleIcon className="h-3.5 w-3.5" />
            <span>MOCK DATA MODE ACTIVE (VITE_USE_MOCK=true) — showing sample responses, not live model predictions</span>
          </span>
        </div>
      )}

      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
            <ShieldCheckIcon className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {APP_CONFIG.appName}
              </h1>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {APP_CONFIG.useMock ? "MOCK DATA" : "Live Dataset API"}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              {APP_CONFIG.tagline}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {isDarkMode ? <SunIcon /> : <MoonIcon />}
            <span>{isDarkMode ? "Light" : "Dark"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
