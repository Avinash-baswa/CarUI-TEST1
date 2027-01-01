/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { CarHeadUnit } from './components/CarHeadUnit';
import { CodeExplorer } from './components/CodeExplorer';
import { ConfigRail } from './components/ConfigRail';
import { SetupChecklist } from './components/SetupChecklist';
import { Toast, ToastState } from './components/Toast';
import { DEFAULT_CONFIG, STORAGE_KEYS, validateWebsiteUrl } from './data/defaults';
import { generateAndroidProject } from './generators/androidCode';
import {
  AppConfig,
  CounterEvent,
  DisplayAspect,
  HeadUnitTab,
  VehicleState,
  WorkspaceView,
} from './types';
import { buildZipBlob, triggerDownload } from './utils/zip';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [view, setView] = useState<WorkspaceView>('simulator');
  const [config, setConfig] = useState<AppConfig>(() => ({
    ...DEFAULT_CONFIG,
    ...loadJson<Partial<AppConfig>>(STORAGE_KEYS.config, {}),
  }));
  const [count, setCount] = useState<number>(() => {
    const saved = loadJson<number>(STORAGE_KEYS.count, 0);
    return typeof saved === 'number' && Number.isFinite(saved) ? saved : 0;
  });
  const [events, setEvents] = useState<CounterEvent[]>(() => {
    const saved = loadJson<CounterEvent[]>(STORAGE_KEYS.events, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [completedSteps, setCompletedSteps] = useState<string[]>(() => {
    const saved = loadJson<string[]>(STORAGE_KEYS.checklist, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [activeTab, setActiveTab] = useState<HeadUnitTab>('counter');
  const [vehicleState, setVehicleState] = useState<VehicleState>('parked');
  const [aspectRatio, setAspectRatio] = useState<DisplayAspect>('widescreen');
  const [phoneHandoffOpen, setPhoneHandoffOpen] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((next: ToastState) => {
    setToast(next);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.count, JSON.stringify(count));
    } catch {
      // Ignore storage quota errors
    }
  }, [count]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events.slice(0, 25)));
    } catch {
      // Ignore storage quota errors
    }
  }, [events]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.checklist, JSON.stringify(completedSteps));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedSteps]);

  useEffect(() => {
    if (vehicleState === 'driving' && phoneHandoffOpen) {
      setPhoneHandoffOpen(false);
    }
  }, [vehicleState, phoneHandoffOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const generatedFiles = useMemo(() => generateAndroidProject(config), [config]);

  const recordEvent = useCallback(
    (type: CounterEvent['type'], prev: number, next: number) => {
      const entry: CounterEvent = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type,
        delta: next - prev,
        previousValue: prev,
        newValue: next,
        timestamp: Date.now(),
      };
      setEvents((curr) => [entry, ...curr].slice(0, 25));
    },
    []
  );

  const handleIncrement = useCallback(() => {
    setCount((prev) => {
      const next = prev + config.stepSize;
      recordEvent('increment', prev, next);
      if (config.targetGoal && prev < config.targetGoal && next >= config.targetGoal) {
        showToast({ message: `Reached target goal of ${config.targetGoal}` });
      }
      return next;
    });
    setPopKey((k) => k + 1);
  }, [config.stepSize, config.targetGoal, recordEvent, showToast]);

  const handleDecrement = useCallback(() => {
    setCount((prev) => {
      const rawNext = prev - config.stepSize;
      const next = config.allowNegative ? rawNext : Math.max(0, rawNext);
      if (next === prev) return prev;
      recordEvent('decrement', prev, next);
      setPopKey((k) => k + 1);
      return next;
    });
  }, [config.allowNegative, config.stepSize, recordEvent]);

  const handleReset = useCallback(() => {
    if (count === 0) return;
    const previous = count;
    setCount(0);
    setPopKey((k) => k + 1);
    recordEvent('reset', previous, 0);
    showToast({
      message: `${config.counterLabel || 'Counter'} reset to 0`,
      actionLabel: 'Undo',
      onAction: () => {
        setCount(previous);
        setPopKey((k) => k + 1);
        setEvents((curr) => curr.slice(1));
      },
    });
  }, [count, config.counterLabel, recordEvent, showToast]);

  const handleUndoLast = useCallback(() => {
    setEvents((curr) => {
      if (curr.length === 0) return curr;
      const [latest, ...rest] = curr;
      setCount(latest.previousValue);
      setPopKey((k) => k + 1);
      showToast({ message: `Restored count to ${latest.previousValue}` });
      return rest;
    });
  }, [showToast]);

  const handleConfigChange = useCallback((patch: Partial<AppConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      if (patch.allowNegative === false) {
        setCount((currentCount) => Math.max(0, currentCount));
      }
      return next;
    });
  }, []);

  const handleOpenPhoneHandoff = useCallback(() => {
    const check = validateWebsiteUrl(config.websiteUrl);
    if (vehicleState !== 'parked' || !check.valid) return;
    setPhoneHandoffOpen(true);
    showToast({ message: 'Simulated phone browser launch (Intent.ACTION_VIEW)' });
  }, [config.websiteUrl, vehicleState, showToast]);

  const handleToggleStep = useCallback((id: string) => {
    setCompletedSteps((curr) =>
      curr.includes(id) ? curr.filter((item) => item !== id) : [...curr, id]
    );
  }, []);

  const handleDownloadBundle = useCallback(() => {
    const slug = (config.appName || 'autocounter')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'autocounter';
    const blob = buildZipBlob(
      generatedFiles.map((file) => ({
        path: file.projectPath,
        content: file.content,
      }))
    );
    triggerDownload(blob, `${slug}-android-auto-starter.zip`);
    showToast({ message: `Downloaded ${slug}-android-auto-starter.zip` });
  }, [config.appName, generatedFiles, showToast]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Three-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setView('simulator')}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            AutoCounter Studio
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="flex items-center gap-5 sm:gap-7" aria-label="Workspace sections">
            {(
              [
                { id: 'simulator', label: 'Simulator' },
                { id: 'code', label: 'Code' },
                { id: 'setup', label: 'Setup' },
              ] as const
            ).map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-blue-600" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            type="button"
            onClick={handleDownloadBundle}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 sm:px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Download Bundle</span>
            <span className="sm:hidden">Export</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1280px] px-5 py-8 sm:px-8 sm:py-10">
        {view === 'simulator' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
                  Two-Tab Android Auto Counter & Website
                </h1>
                <p className="text-sm text-slate-600 max-w-2xl">
                  Test your Counter and Website tabs inside an official Car App Library TabTemplate
                  simulator, then export the live Kotlin and Manifest files for Android Studio.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
                <span>{config.appName || 'AutoCounter'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{config.carCategory}</span>
                <span aria-hidden="true">·</span>
                <span>Parked-safe URL launch</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_350px] items-start">
              <div className="min-w-0 space-y-8">
                <CarHeadUnit
                  config={config}
                  count={count}
                  popKey={popKey}
                  activeTab={activeTab}
                  vehicleState={vehicleState}
                  aspectRatio={aspectRatio}
                  phoneHandoffOpen={phoneHandoffOpen}
                  onTabChange={setActiveTab}
                  onIncrement={handleIncrement}
                  onDecrement={handleDecrement}
                  onReset={handleReset}
                  onVehicleStateChange={setVehicleState}
                  onAspectChange={setAspectRatio}
                  onOpenPhoneHandoff={handleOpenPhoneHandoff}
                  onClosePhoneHandoff={() => setPhoneHandoffOpen(false)}
                />

                {/* Key Android Auto Rules strip */}
                <div className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 md:grid-cols-3">
                  <div className="space-y-1.5">
                    <h2 className="font-display text-sm font-semibold text-slate-900">
                      TabTemplate (API 6+)
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-600">
                      Supports 2 to 4 top-level tabs with both an icon and short label. Headers
                      inside child templates are omitted by the head unit host.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-display text-sm font-semibold text-slate-900">
                      ListTemplate for Counter
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-600">
                      Android Auto forbids click listeners on Pane rows, so the exported Counter tab
                      uses ListTemplate for safe +{config.stepSize}, -{config.stepSize}, and Reset
                      rows.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-display text-sm font-semibold text-slate-900">
                      No Embedded WebView
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-600">
                      Templated car apps cannot render web pages on screen. The Website tab uses
                      ParkedOnlyOnClickListener to open your link on the phone while stopped.
                    </p>
                  </div>
                </div>
              </div>

              <ConfigRail
                config={config}
                events={events}
                onChange={handleConfigChange}
                onUndoLast={handleUndoLast}
                onClearHistory={() => {
                  setEvents([]);
                  showToast({ message: 'Cleared recent activity' });
                }}
              />
            </div>
          </div>
        )}

        {view === 'code' && (
          <CodeExplorer
            files={generatedFiles}
            onCopySuccess={(message) => showToast({ message })}
            onDownloadBundle={handleDownloadBundle}
          />
        )}

        {view === 'setup' && (
          <SetupChecklist
            completedIds={completedSteps}
            onToggleStep={handleToggleStep}
            onResetProgress={() => {
              setCompletedSteps([]);
              showToast({ message: 'Checklist progress cleared' });
            }}
            onCopySuccess={(message) => showToast({ message })}
          />
        )}
      </main>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
