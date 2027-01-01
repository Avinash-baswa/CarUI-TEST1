import { useEffect, useState } from 'react';
import {
  BatteryMedium,
  ExternalLink,
  Globe,
  Grid2x2,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Wifi,
  X,
  PlusSquare,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { validateWebsiteUrl } from '../data/defaults';
import { AppConfig, DisplayAspect, HeadUnitTab, VehicleState } from '../types';

interface CarHeadUnitProps {
  config: AppConfig;
  count: number;
  popKey: number;
  activeTab: HeadUnitTab;
  vehicleState: VehicleState;
  aspectRatio: DisplayAspect;
  phoneHandoffOpen: boolean;
  onTabChange: (tab: HeadUnitTab) => void;
  onIncrement: () => void;
  onDecrement: () => void;
  onReset: () => void;
  onVehicleStateChange: (state: VehicleState) => void;
  onAspectChange: (aspect: DisplayAspect) => void;
  onOpenPhoneHandoff: () => void;
  onClosePhoneHandoff: () => void;
}

export function CarHeadUnit({
  config,
  count,
  popKey,
  activeTab,
  vehicleState,
  aspectRatio,
  phoneHandoffOpen,
  onTabChange,
  onIncrement,
  onDecrement,
  onReset,
  onVehicleStateChange,
  onAspectChange,
  onOpenPhoneHandoff,
  onClosePhoneHandoff,
}: CarHeadUnitProps) {
  const [clock, setClock] = useState(() => formatClock(new Date()));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(formatClock(new Date()));
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const urlCheck = validateWebsiteUrl(config.websiteUrl);
  const goal = config.targetGoal && config.targetGoal > 0 ? config.targetGoal : null;
  const goalReached = goal !== null && count >= goal;
  const progressPct = goal !== null ? Math.min(100, Math.max(0, (count / goal) * 100)) : 0;
  const isParked = vehicleState === 'parked';
  const canDecrement = config.allowNegative || count > 0;
  const canOpenWebsite = isParked && urlCheck.valid;

  const screenAspectClass =
    aspectRatio === 'widescreen' ? 'min-h-[380px] sm:aspect-[16/9]' : 'min-h-[380px] sm:aspect-[5/3] max-w-[680px] mx-auto';

  return (
    <div className="space-y-4">
      {/* Head unit toolbar above screen */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="font-medium text-slate-900">Simulated Head Unit</span>
          <span aria-hidden="true">·</span>
          <span>TabTemplate (2 tabs)</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Car API 6</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Vehicle state toggle */}
          <div
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1"
            role="group"
            aria-label="Vehicle state"
          >
            <button
              type="button"
              onClick={() => onVehicleStateChange('parked')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isParked
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Parked
            </button>
            <button
              type="button"
              onClick={() => onVehicleStateChange('driving')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                !isParked
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Driving
            </button>
          </div>

          {/* Aspect ratio toggle */}
          <div
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1"
            role="group"
            aria-label="Display aspect ratio"
          >
            <button
              type="button"
              onClick={() => onAspectChange('widescreen')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                aspectRatio === 'widescreen'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              16:9 Wide
            </button>
            <button
              type="button"
              onClick={() => onAspectChange('standard')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                aspectRatio === 'standard'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Standard
            </button>
          </div>
        </div>
      </div>

      {/* Physical matte automotive bezel */}
      <div className="rounded-2xl bg-[#10141B] p-3 sm:p-4 border border-slate-800">
        <div
          className={`flex w-full overflow-hidden rounded-xl bg-[#0D1117] border border-[#222936] text-[#E6EDF3] ${screenAspectClass}`}
        >
          {/* Left Android Auto rail dock */}
          <aside
            aria-label="Head unit status rail"
            className="flex w-14 shrink-0 flex-col items-center justify-between border-r border-[#1E2430] bg-[#0B0E14] py-4 px-2 select-none"
          >
            <div className="flex flex-col items-center gap-2">
              <span className="font-mono text-[13px] font-medium tabular-nums text-[#E6EDF3]">
                {clock}
              </span>
              <div className="flex flex-col items-center gap-1.5 text-[#8B949E]">
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                <BatteryMedium className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>

            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => onTabChange('counter')}
                title="Counter tab"
                aria-label="Switch to Counter tab"
                className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-blue-500 ${
                  activeTab === 'counter'
                    ? 'bg-[#2563EB]/20 text-[#60A5FA]'
                    : 'text-[#8B949E] hover:bg-[#1B2230] hover:text-[#E6EDF3]'
                }`}
              >
                <PlusSquare className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onTabChange('website')}
                title="Website tab"
                aria-label="Switch to Website tab"
                className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-blue-500 ${
                  activeTab === 'website'
                    ? 'bg-[#2563EB]/20 text-[#60A5FA]'
                    : 'text-[#8B949E] hover:bg-[#1B2230] hover:text-[#E6EDF3]'
                }`}
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="h-px w-6 bg-[#1E2430]" />
              <div
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6E7681]"
                title="Android Auto launcher"
                aria-hidden="true"
              >
                <Grid2x2 className="h-4 w-4" />
              </div>
            </div>
          </aside>

          {/* Main TabTemplate viewport */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Official TabTemplate top bar */}
            <div className="flex h-14 shrink-0 items-center gap-4 border-b border-[#1E2430] bg-[#11161F] px-4 sm:px-5">
              {/* Action.APP_ICON */}
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white font-display text-sm font-bold"
                title={config.appName || 'AutoCounter'}
                aria-hidden="true"
              >
                {(config.appName || 'A').trim().charAt(0).toUpperCase()}
              </div>

              {/* TabTemplate tabs (2 official tabs: icon + short label) */}
              <div className="flex h-full items-stretch gap-2" role="tablist" aria-label="Android Auto app tabs">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'counter'}
                  onClick={() => onTabChange('counter')}
                  className={`relative flex items-center gap-2 px-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-500 ${
                    activeTab === 'counter'
                      ? 'text-white'
                      : 'text-[#8B949E] hover:text-[#D0D7DE]'
                  }`}
                >
                  <PlusSquare className="h-4 w-4" aria-hidden="true" />
                  Counter
                  {activeTab === 'counter' && (
                    <span className="absolute bottom-0 left-2 right-2 h-[3px] rounded-t-full bg-[#3B82F6]" />
                  )}
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'website'}
                  onClick={() => onTabChange('website')}
                  className={`relative flex items-center gap-2 px-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-500 ${
                    activeTab === 'website'
                      ? 'text-white'
                      : 'text-[#8B949E] hover:text-[#D0D7DE]'
                  }`}
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  Website
                  {activeTab === 'website' && (
                    <span className="absolute bottom-0 left-2 right-2 h-[3px] rounded-t-full bg-[#3B82F6]" />
                  )}
                </button>
              </div>

              {/* Explicit Parked/Driving status readout inside host chrome */}
              <div className="ml-auto hidden sm:flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0">
                {isParked ? (
                  <span className="text-[#4ADE80]">Parked</span>
                ) : (
                  <span className="text-[#FBBF24]">Driving</span>
                )}
              </div>
            </div>

            {/* TabContents container */}
            <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
              {activeTab === 'counter' ? (
                <div
                  key="pane-counter"
                  className="animate-tab-enter flex flex-1 flex-col justify-between gap-5"
                >
                  {/* Pane rows */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222936] pb-4">
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-medium text-[#9BA3AE] truncate">
                          {config.counterLabel || 'Counter'}
                        </p>
                        <div className="flex items-baseline gap-3">
                          <span
                            key={popKey}
                            className="animate-counter-pop font-mono text-5xl sm:text-6xl font-semibold tabular-nums tracking-tight text-white"
                          >
                            {count}
                          </span>
                          <span className="font-mono text-sm tabular-nums text-[#8B949E]">
                            step ±{config.stepSize}
                          </span>
                        </div>
                      </div>

                      {goal !== null && (
                        <div className="text-right space-y-1">
                          <div className="inline-flex items-center gap-1.5 text-xs font-medium">
                            {goalReached ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
                                <span className="text-[#4ADE80]">Goal reached</span>
                              </>
                            ) : (
                              <span className="text-[#9BA3AE] tabular-nums">
                                {Math.max(0, goal - count)} remaining of {goal}
                              </span>
                            )}
                          </div>
                          <div className="h-2 w-40 overflow-hidden rounded-full bg-[#212733]">
                            <div
                              className={`h-full rounded-full transition-all duration-200 ${
                                goalReached ? 'bg-[#16A34A]' : 'bg-[#2563EB]'
                              }`}
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Interactive Row: Reset counter */}
                    <button
                      type="button"
                      onClick={onReset}
                      disabled={count === 0}
                      className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#161B24] px-4 py-3 text-left transition-colors hover:bg-[#1E2532] disabled:opacity-45 disabled:hover:bg-[#161B24] focus-visible:outline-2 focus-visible:outline-blue-500 min-h-[52px]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#E6EDF3]">Reset counter</div>
                        <div className="text-xs text-[#8B949E] truncate">
                          Sets {config.counterLabel || 'counter'} back to 0
                        </div>
                      </div>
                      <RotateCcw className="h-4 w-4 shrink-0 text-[#9BA3AE]" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Pane action row (strictly max 2 actions per Android Auto spec) */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onIncrement}
                      className="flex h-14 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-base font-semibold text-white transition-transform active:scale-[0.98] hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 whitespace-nowrap"
                    >
                      <Plus className="h-5 w-5" aria-hidden="true" />
                      <span className="tabular-nums">+{config.stepSize}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onDecrement}
                      disabled={!canDecrement}
                      className="flex h-14 items-center justify-center gap-2 rounded-xl bg-[#212733] px-5 text-base font-semibold text-[#E6EDF3] transition-transform active:scale-[0.98] hover:bg-[#2B3342] disabled:opacity-40 disabled:hover:bg-[#212733] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 whitespace-nowrap"
                    >
                      <Minus className="h-5 w-5" aria-hidden="true" />
                      <span className="tabular-nums">-{config.stepSize}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  key="pane-website"
                  className="animate-tab-enter flex flex-1 flex-col justify-between gap-5"
                >
                  {/* Pane rows for Website */}
                  <div className="space-y-3">
                    <div className="rounded-xl bg-[#161B24] px-4 py-4 space-y-1">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-base font-semibold text-white truncate">
                          {config.websiteTitle || 'My Website'}
                        </span>
                        <Smartphone className="h-4 w-4 shrink-0 text-[#8B949E]" aria-hidden="true" />
                      </div>
                      <p className="font-mono text-xs sm:text-sm text-[#93C5FD] break-all">
                        {config.websiteUrl || 'No URL configured'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#161B24] px-4 py-3.5 space-y-1">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        {!urlCheck.valid ? (
                          <>
                            <AlertTriangle className="h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
                            <span className="text-[#FCA5A5]">Invalid website URL</span>
                          </>
                        ) : isParked ? (
                          <>
                            <ShieldCheck className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                            <span className="text-[#4ADE80]">Opens on phone while parked</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-4 w-4 shrink-0 text-[#FBBF24]" aria-hidden="true" />
                            <span className="text-[#FBBF24]">Blocked while driving</span>
                          </>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-[#9BA3AE]">
                        {!urlCheck.valid
                          ? urlCheck.error
                          : isParked
                          ? 'Android Auto blocks embedded WebViews in templated apps. Tapping below triggers ParkedOnlyOnClickListener to open the link on your phone.'
                          : 'ParkedOnlyOnClickListener disables browser launches while the vehicle is moving to prevent driver distraction.'}
                      </p>
                    </div>
                  </div>

                  {/* Single primary Pane action */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={onOpenPhoneHandoff}
                      disabled={!canOpenWebsite}
                      className="flex h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-[#2563EB] px-5 text-base font-semibold text-white transition-transform active:scale-[0.98] hover:bg-[#1D4ED8] disabled:bg-[#212733] disabled:text-[#8B949E] disabled:hover:bg-[#212733] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 whitespace-nowrap"
                    >
                      {canOpenWebsite ? (
                        <>
                          <ExternalLink className="h-5 w-5" aria-hidden="true" />
                          <span>Open on Phone</span>
                        </>
                      ) : !urlCheck.valid ? (
                        <>
                          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                          <span>Fix Website URL to Enable</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-5 w-5" aria-hidden="true" />
                          <span>Park Vehicle to Open</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Caption clarifying real Android Auto constraint */}
      <p className="text-xs text-slate-500">
        Child template headers are omitted automatically inside Android Auto TabTemplate. Use the
        vehicle toggle above to verify how ParkedOnlyOnClickListener responds while moving.
      </p>

      {/* Simulated Phone Handoff Panel (appears when Open on Phone is tapped while parked) */}
      {phoneHandoffOpen && (
        <div className="animate-tab-enter rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>Phone Handoff Triggered</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono text-slate-500">Intent.ACTION_VIEW</span>
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                {config.websiteTitle || 'My Website'}
              </h3>
              <p className="font-mono text-xs text-slate-600 break-all">
                {urlCheck.valid ? urlCheck.normalized : config.websiteUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={onClosePhoneHandoff}
              aria-label="Close phone handoff preview"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-600 max-w-md">
              On a real Android phone connected to Android Auto, tapping this action while parked
              opens your URL in the default browser app.
            </p>
            {urlCheck.valid && (
              <a
                href={urlCheck.normalized}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open Site in New Tab
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function formatClock(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const h12 = hours % 12 || 12;
  return `${h12}:${minutes}`;
}
