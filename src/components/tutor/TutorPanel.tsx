"use client";

import { useEffect, useMemo, useRef } from "react";
import { Info, Loader2, Sparkles, Trash2, X } from "lucide-react";
import { getTutorSuggestions } from "@/lib/tutor/suggestions";
import type { TutorContextSnapshot } from "@/lib/tutor/types";
import type { UseTutorReturn } from "@/hooks/useTutor";
import { TutorComposer } from "./TutorComposer";
import { TutorMessage } from "./TutorMessage";

interface TutorPanelProps {
  readonly tutor: UseTutorReturn;
  readonly snapshot: TutorContextSnapshot;
  readonly labLabel: string;
}

export function TutorPanel({ tutor, snapshot, labLabel }: TutorPanelProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const suggestions = useMemo(() => getTutorSuggestions(snapshot), [snapshot]);

  useEffect(() => {
    if (!tutor.isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        tutor.close();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tutor]);

  useEffect(() => {
    if (!tutor.isOpen) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [tutor.isOpen, tutor.messages.length, tutor.isLoading]);

  if (!tutor.isOpen) return null;

  return (
    <>
      {/* Backdrop for mobile and tablet */}
      <div
        className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[1px] xl:bg-slate-950/15"
        aria-hidden="true"
        onClick={tutor.close}
      />

      <aside
        role="dialog"
        aria-modal="false"
        aria-label="Ask PaperPortal AI physics tutor"
        data-testid="tutor-panel"
        className="fixed inset-x-0 bottom-0 z-50 flex h-[86dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[var(--border)] bg-slate-50 shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:h-dvh sm:w-[410px] sm:rounded-none sm:rounded-l-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-white px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-[family-name:var(--font-display)] text-sm font-semibold text-slate-900">
                Ask PaperPortal
              </h2>
              <p className="truncate text-[11px] text-slate-500">{labLabel} tutor</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {tutor.messages.length > 0 && (
              <button
                type="button"
                onClick={tutor.clear}
                data-testid="tutor-clear"
                aria-label="Clear conversation"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={tutor.close}
              data-testid="tutor-close"
              aria-label="Close tutor panel"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Live context summary */}
        <div className="border-b border-slate-200/80 bg-white/80 px-4 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Live context
          </p>
          <p
            data-testid="tutor-context-summary"
            className="mt-0.5 truncate font-[family-name:var(--font-mono)] text-[11px] text-slate-700"
            title={tutor.snapshotSummary}
          >
            {tutor.snapshotSummary}
          </p>
          {tutor.contextChangedSinceLastAnswer && (
            <p
              data-testid="tutor-context-changed"
              className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-[11px] text-amber-800"
            >
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Parameters changed since the last answer. Ask again to update.
            </p>
          )}
        </div>

        {/* Messages or welcome state */}
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-3.5 py-4">
          {tutor.messages.length === 0 ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-indigo-100 bg-white p-4">
                <p className="text-sm font-semibold text-slate-900">
                  Curious about what you see?
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                  Ask about your exact simulation values, equations, graphs, or what would happen if
                  you changed a parameter. PaperPortal answers using the live deterministic physics
                  engine.
                </p>
              </div>

              <div>
                <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Suggested questions
                </p>
                <div className="space-y-1.5">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      data-testid="tutor-suggestion"
                      onClick={() => void tutor.ask(suggestion)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-[13px] font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              {tutor.messages.map((message) => (
                <TutorMessage
                  key={message.id}
                  message={message}
                  isStale={
                    message.experiment ? tutor.isActionStale(message.experiment) : false
                  }
                  canUndo={tutor.canUndoExperiment}
                  onFollowUp={(q) => void tutor.ask(q)}
                  onRetry={() => void tutor.retry()}
                  onApplyExperiment={tutor.applyExperiment}
                  onUndoExperiment={tutor.undoExperiment}
                />
              ))}

              {tutor.isLoading && (
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-[13px] text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-600" aria-hidden="true" />
                  <span>Analyzing your experiment state…</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Composer */}
        <TutorComposer
          isLoading={tutor.isLoading}
          onSubmit={(q) => void tutor.ask(q)}
          onCancel={tutor.cancel}
        />
      </aside>
    </>
  );
}
