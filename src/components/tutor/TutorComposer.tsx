"use client";

import { useRef, useState } from "react";
import { Send, Square } from "lucide-react";
import { TUTOR_LIMITS } from "@/lib/tutor/schemas";

interface TutorComposerProps {
  readonly isLoading: boolean;
  readonly onSubmit: (question: string) => void;
  readonly onCancel: () => void;
}

export function TutorComposer({ isLoading, onSubmit, onCancel }: TutorComposerProps) {
  const [draft, setDraft] = useState("");
  const isComposingRef = useRef(false);

  const canSend = draft.trim().length > 0 && !isLoading;

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed || isLoading) return;
    setDraft("");
    onSubmit(trimmed);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleSend();
      }}
      className="border-t border-[var(--border)] bg-white px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5"
    >
      <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 focus-within:border-indigo-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
        <label htmlFor="tutor-question-input" className="sr-only">
          Ask a physics question about your current experiment
        </label>
        <textarea
          id="tutor-question-input"
          data-testid="tutor-input"
          rows={1}
          value={draft}
          maxLength={TUTOR_LIMITS.maxQuestionChars}
          placeholder="Ask why, what happens if, or explain a graph..."
          onChange={(e) => setDraft(e.target.value)}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={() => {
            isComposingRef.current = false;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !isComposingRef.current) {
              e.preventDefault();
              handleSend();
            }
          }}
          className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-1.5 text-[13px] leading-snug text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />

        {isLoading ? (
          <button
            type="button"
            onClick={onCancel}
            data-testid="tutor-stop"
            aria-label="Stop generating answer"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            data-testid="tutor-send"
            aria-label="Send question"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="mt-1.5 px-1 text-[10px] leading-snug text-slate-500">
        AI explanations may contain mistakes. Check numerical results against the simulation.
      </p>
    </form>
  );
}
