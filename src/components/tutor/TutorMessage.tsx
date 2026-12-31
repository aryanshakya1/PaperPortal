"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { MathExpression } from "@/components/lab/equations/MathExpression";
import type { TutorChatMessage, ValidatedExperimentAction } from "@/lib/tutor/types";
import { TutorExperimentCard } from "./TutorExperimentCard";

interface TutorMessageProps {
  readonly message: TutorChatMessage;
  readonly isStale: boolean;
  readonly canUndo: boolean;
  readonly onFollowUp: (question: string) => void;
  readonly onRetry: () => void;
  readonly onApplyExperiment: (messageId: string, action: ValidatedExperimentAction) => void;
  readonly onUndoExperiment: (messageId: string) => void;
}

export function TutorMessage({
  message,
  isStale,
  canUndo,
  onFollowUp,
  onRetry,
  onApplyExperiment,
  onUndoExperiment,
}: TutorMessageProps) {
  if (message.role === "user") {
    return (
      <div className="flex flex-col items-end">
        <div className="max-w-[88%] rounded-2xl rounded-tr-sm bg-slate-900 px-3.5 py-2.5 text-[13px] leading-relaxed text-white">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  if (message.error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-[13px] text-amber-950"
      >
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="leading-relaxed">{message.content}</p>
            {message.error.retryable && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start">
      <div className="w-full rounded-2xl rounded-tl-sm border border-[var(--border)] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-slate-800">
          {message.content}
        </p>

        {message.groundedQuantities && message.groundedQuantities.length > 0 && (
          <div
            data-testid="tutor-grounded-quantities"
            className="mt-3 flex flex-wrap gap-1.5"
          >
            {message.groundedQuantities.map((q) => (
              <span
                key={`${q.source}-${q.id}`}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] ${
                  q.source === "proposed"
                    ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                    : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                <span className="font-sans text-[10px] font-medium opacity-75">
                  {q.source === "proposed" ? "Proposed " : ""}
                  {q.label}:
                </span>
                <span className="font-semibold">{q.formatted}</span>
              </span>
            ))}
          </div>
        )}

        {message.unitWarning && (
          <p
            data-testid="tutor-unit-warning"
            className="mt-2.5 inline-flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] leading-snug text-amber-900"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
            <span>{message.unitWarning}</span>
          </p>
        )}

        {message.equations && message.equations.length > 0 && (
          <div className="mt-3 space-y-2">
            {message.equations.map((eq, idx) => (
              <div
                key={`${eq.label}-${idx}`}
                className="overflow-x-auto rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
              >
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {eq.label}
                </p>
                <MathExpression latex={eq.latex} displayMode={false} className="text-sm text-slate-900" />
              </div>
            ))}
          </div>
        )}

        {message.experiment && (
          <TutorExperimentCard
            action={message.experiment}
            isApplied={Boolean(message.applied)}
            isUndone={Boolean(message.undone)}
            isStale={isStale}
            canUndo={canUndo}
            onApply={() => onApplyExperiment(message.id, message.experiment!)}
            onUndo={() => onUndoExperiment(message.id)}
          />
        )}

        {message.followUpQuestions && message.followUpQuestions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {message.followUpQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onFollowUp(q)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <p className="mt-2.5 border-t border-slate-100 pt-2 font-[family-name:var(--font-mono)] text-[10px] text-slate-400">
          Answered for: {message.snapshotSummary}
        </p>
      </div>
    </div>
  );
}
