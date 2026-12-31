"use client";

import { ArrowRight, Check, FlaskConical, RotateCcw } from "lucide-react";
import type { ValidatedExperimentAction } from "@/lib/tutor/types";

interface TutorExperimentCardProps {
  readonly action: ValidatedExperimentAction;
  readonly isApplied: boolean;
  readonly isUndone: boolean;
  readonly isStale: boolean;
  readonly canUndo: boolean;
  readonly onApply: () => void;
  readonly onUndo: () => void;
}

export function TutorExperimentCard({
  action,
  isApplied,
  isUndone,
  isStale,
  canUndo,
  onApply,
  onUndo,
}: TutorExperimentCardProps) {
  return (
    <div
      data-testid="tutor-experiment-card"
      className="mt-3 rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-3 text-xs text-slate-800"
    >
      <div className="flex items-start gap-2">
        <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-700">
            Try this experiment
          </p>
          <p className="mt-0.5 text-[13px] font-semibold text-slate-900">{action.title}</p>
          <p className="mt-1 leading-relaxed text-slate-600">{action.reason}</p>
        </div>
      </div>

      {action.changes.length > 0 && (
        <div className="mt-2.5 space-y-1 rounded-lg bg-white/80 p-2">
          {action.changes.map((row) => (
            <div key={row.key} className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-slate-600">{row.label}</span>
              <span className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-slate-900">
                <span className="text-slate-400">{row.before}</span>
                <ArrowRight className="h-3 w-3 text-indigo-500" aria-hidden="true" />
                <span className="font-semibold text-indigo-700">{row.after}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      {action.predictions.length > 0 && (
        <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-3">
          {action.predictions.map((pred) => (
            <div key={pred.label} className="rounded-lg bg-white/70 px-2 py-1.5">
              <p className="text-[10px] font-medium text-slate-500">{pred.label}</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-slate-900">
                {pred.after}
              </p>
              <p className="font-[family-name:var(--font-mono)] text-[10px] text-slate-400">
                was {pred.before}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {isApplied ? (
          <>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Applied to lab
            </span>
            {canUndo && (
              <button
                type="button"
                onClick={onUndo}
                data-testid="tutor-undo-experiment"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Undo
              </button>
            )}
          </>
        ) : (
          <>
            <span className="text-[10px] text-slate-500">
              {isUndone
                ? "Reverted to previous parameters."
                : isStale
                  ? "Your experiment settings have changed. Ask again to try this suggestion with the current values."
                  : "Predictions computed by the physics engine."}
            </span>
            <button
              type="button"
              onClick={onApply}
              disabled={isStale}
              data-testid="tutor-apply-experiment"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-[11px] font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Apply experiment
            </button>
          </>
        )}
      </div>
    </div>
  );
}
