import { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { SETUP_STEPS } from '../data/defaults';

interface SetupChecklistProps {
  completedIds: string[];
  onToggleStep: (id: string) => void;
  onResetProgress: () => void;
  onCopySuccess: (message: string) => void;
}

export function SetupChecklist({
  completedIds,
  onToggleStep,
  onResetProgress,
  onCopySuccess,
}: SetupChecklistProps) {
  const [copiedCmdId, setCopiedCmdId] = useState<string | null>(null);

  const completedCount = completedIds.length;
  const totalCount = SETUP_STEPS.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const sections = Array.from(new Set(SETUP_STEPS.map((step) => step.section)));

  const handleCopyCommand = async (stepId: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedCmdId(stepId);
      onCopySuccess('Copied command to clipboard');
      window.setTimeout(() => setCopiedCmdId((curr) => (curr === stepId ? null : curr)), 1800);
    } catch {
      onCopySuccess('Copy unavailable in this browser context');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            GitHub & APK Build Guide
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Download the complete Gradle project ZIP, push it to GitHub to build your installable
            Android APK automatically with GitHub Actions, then enable Android Auto testing.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="font-mono text-sm font-semibold tabular-nums text-slate-900">
              {completedCount} / {totalCount} done
            </div>
            <div className="mt-1 h-1.5 w-36 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {completedCount > 0 && (
            <button
              type="button"
              onClick={onResetProgress}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
        {sections.map((sectionName) => {
          const steps = SETUP_STEPS.filter((step) => step.section === sectionName);
          return (
            <section key={sectionName} className="p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {sectionName}
              </h2>

              <ul className="divide-y divide-slate-100">
                {steps.map((step) => {
                  const isDone = completedIds.includes(step.id);
                  return (
                    <li key={step.id} className="py-4 first:pt-1 last:pb-0">
                      <div className="flex items-start gap-3.5">
                        <button
                          type="button"
                          onClick={() => onToggleStep(step.id)}
                          aria-pressed={isDone}
                          aria-label={`Mark "${step.title}" as ${isDone ? 'incomplete' : 'complete'}`}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                            isDone
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 bg-white hover:border-slate-400'
                          }`}
                        >
                          {isDone && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        </button>

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => onToggleStep(step.id)}
                              className={`text-left text-sm font-medium transition-colors ${
                                isDone ? 'text-slate-400 line-through' : 'text-slate-900'
                              }`}
                            >
                              {step.title}
                            </button>
                            <p className="text-xs leading-relaxed text-slate-600 max-w-3xl">
                              {step.description}
                            </p>
                          </div>

                          {step.command && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                              <code className="font-mono text-xs text-slate-800 break-all">
                                {step.command}
                              </code>
                              <button
                                type="button"
                                onClick={() => handleCopyCommand(step.id, step.command!)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
                              >
                                {copiedCmdId === step.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
