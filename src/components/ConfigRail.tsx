import { Undo2 } from 'lucide-react';
import { CATEGORY_OPTIONS, validatePackageId, validateWebsiteUrl } from '../data/defaults';
import { AppConfig, CarCategory, CounterEvent } from '../types';

interface ConfigRailProps {
  config: AppConfig;
  events: CounterEvent[];
  onChange: (patch: Partial<AppConfig>) => void;
  onUndoLast: () => void;
  onClearHistory: () => void;
}

export function ConfigRail({
  config,
  events,
  onChange,
  onUndoLast,
  onClearHistory,
}: ConfigRailProps) {
  const pkgCheck = validatePackageId(config.packageId);
  const urlCheck = validateWebsiteUrl(config.websiteUrl);
  const activeCategory =
    CATEGORY_OPTIONS.find((item) => item.value === config.carCategory) ?? CATEGORY_OPTIONS[0];

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      {/* App & Android identity */}
      <section className="p-5 space-y-4">
        <div className="space-y-0.5">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            App Configuration
          </h2>
          <p className="text-xs text-slate-500">
            Updates both the simulator and the exported Kotlin files.
          </p>
        </div>

        <div className="grid gap-3.5">
          <div className="space-y-1.5">
            <label htmlFor="cfg-app-name" className="block text-xs font-medium text-slate-700">
              App Name
            </label>
            <input
              id="cfg-app-name"
              type="text"
              value={config.appName}
              onChange={(e) => onChange({ appName: e.target.value })}
              placeholder="AutoCounter"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cfg-package" className="block text-xs font-medium text-slate-700">
              Android Package ID
            </label>
            <input
              id="cfg-package"
              type="text"
              value={config.packageId}
              onChange={(e) => onChange({ packageId: e.target.value })}
              placeholder="com.example.autocounter"
              className={`w-full rounded-lg border bg-slate-50/70 px-3 py-2 font-mono text-xs text-slate-900 transition-colors focus:bg-white focus:outline-none ${
                pkgCheck.valid
                  ? 'border-slate-200 focus:border-blue-500'
                  : 'border-red-300 focus:border-red-500'
              }`}
            />
            {!pkgCheck.valid && (
              <p className="text-xs text-red-600">{pkgCheck.error}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cfg-category" className="block text-xs font-medium text-slate-700">
              Car App Category
            </label>
            <select
              id="cfg-category"
              value={config.carCategory}
              onChange={(e) => onChange({ carCategory: e.target.value as CarCategory })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none"
            >
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 leading-relaxed">{activeCategory.note}</p>
          </div>
        </div>
      </section>

      {/* Counter settings */}
      <section className="border-t border-slate-100 p-5 space-y-4">
        <h3 className="font-display text-sm font-semibold text-slate-900">Counter Tab</h3>

        <div className="grid gap-3.5">
          <div className="space-y-1.5">
            <label htmlFor="cfg-label" className="block text-xs font-medium text-slate-700">
              Counter Label
            </label>
            <input
              id="cfg-label"
              type="text"
              value={config.counterLabel}
              onChange={(e) => onChange({ counterLabel: e.target.value })}
              placeholder="Daily Stops"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">Step Size</span>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                {([1, 5, 10] as const).map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => onChange({ stepSize: step })}
                    className={`rounded-md py-1.5 font-mono text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      config.stepSize === step
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ±{step}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cfg-goal" className="block text-xs font-medium text-slate-700">
                Target Goal
              </label>
              <input
                id="cfg-goal"
                type="number"
                min={1}
                max={9999}
                value={config.targetGoal ?? ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  if (!val) {
                    onChange({ targetGoal: null });
                    return;
                  }
                  const parsed = Math.max(1, Math.min(9999, Math.floor(Number(val))));
                  if (!Number.isNaN(parsed)) {
                    onChange({ targetGoal: parsed });
                  }
                }}
                placeholder="None"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 font-mono text-sm tabular-nums text-slate-900 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 pt-0.5 text-xs text-slate-700">
            <span>Allow negative values</span>
            <input
              type="checkbox"
              checked={config.allowNegative}
              onChange={(e) => onChange({ allowNegative: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
          </label>
        </div>
      </section>

      {/* Website settings */}
      <section className="border-t border-slate-100 p-5 space-y-4">
        <h3 className="font-display text-sm font-semibold text-slate-900">Website Tab</h3>

        <div className="grid gap-3.5">
          <div className="space-y-1.5">
            <label htmlFor="cfg-site-title" className="block text-xs font-medium text-slate-700">
              Website Title
            </label>
            <input
              id="cfg-site-title"
              type="text"
              value={config.websiteTitle}
              onChange={(e) => onChange({ websiteTitle: e.target.value })}
              placeholder="My Website"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cfg-site-url" className="block text-xs font-medium text-slate-700">
              Website URL (HTTPS)
            </label>
            <input
              id="cfg-site-url"
              type="url"
              value={config.websiteUrl}
              onChange={(e) => onChange({ websiteUrl: e.target.value })}
              placeholder="https://example.com"
              className={`w-full rounded-lg border bg-slate-50/70 px-3 py-2 font-mono text-xs text-slate-900 transition-colors focus:bg-white focus:outline-none ${
                urlCheck.valid
                  ? 'border-slate-200 focus:border-blue-500'
                  : 'border-red-300 focus:border-red-500'
              }`}
            />
            {!urlCheck.valid && (
              <p className="text-xs text-red-600">{urlCheck.error}</p>
            )}
          </div>
        </div>
      </section>

      {/* Activity log */}
      <section className="border-t border-slate-100 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-slate-900">Recent Activity</h3>
          <div className="flex items-center gap-2">
            {events.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={onUndoLast}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 whitespace-nowrap"
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600 whitespace-nowrap"
                >
                  Clear
                </button>
              </>
            )}
          </div>
        </div>

        {events.length === 0 ? (
          <p className="text-xs text-slate-500">
            No taps recorded yet. Use +{config.stepSize} or -{config.stepSize} in the simulated
            car screen.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
            {events.slice(0, 6).map((evt) => {
              const label =
                evt.type === 'reset'
                  ? 'Reset to 0'
                  : evt.type === 'increment'
                  ? `Added ${evt.delta}`
                  : `Subtracted ${Math.abs(evt.delta)}`;
              return (
                <li
                  key={evt.id}
                  className="flex items-center justify-between gap-3 py-2 text-xs"
                >
                  <span className="text-slate-700">{label}</span>
                  <div className="flex items-center gap-2 font-mono tabular-nums text-slate-500">
                    <span className="text-slate-900">
                      {evt.previousValue} → {evt.newValue}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatTime(evt.timestamp)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, '0')}:${d
    .getMinutes()
    .toString()
    .padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
}
