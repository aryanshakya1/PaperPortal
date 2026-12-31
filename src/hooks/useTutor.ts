"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildTutorSnapshotKey, buildTutorSnapshotSummary } from "@/lib/tutor/context";
import { isExperimentActionStale } from "@/lib/tutor/experiment-actions";
import { TUTOR_LIMITS } from "@/lib/tutor/schemas";
import type {
  TutorApiResponse,
  TutorChatMessage,
  TutorContextSnapshot,
  TutorHistoryEntry,
  ValidatedExperimentAction,
} from "@/lib/tutor/types";

const CLIENT_TIMEOUT_MS = 28_000;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface UseTutorOptions {
  readonly snapshot: TutorContextSnapshot;
  readonly onApplyExperiment: (action: ValidatedExperimentAction) => boolean;
  readonly onUndoExperiment: () => void;
  readonly canUndoExperiment: boolean;
}

export interface UseTutorReturn {
  readonly isOpen: boolean;
  readonly open: () => void;
  readonly close: () => void;
  readonly toggle: () => void;
  readonly messages: readonly TutorChatMessage[];
  readonly isLoading: boolean;
  readonly lastQuestion: string | null;
  readonly snapshotKey: string;
  readonly snapshotSummary: string;
  readonly contextChangedSinceLastAnswer: boolean;
  readonly ask: (rawQuestion: string) => Promise<void>;
  readonly cancel: () => void;
  readonly retry: () => Promise<void>;
  readonly clear: () => void;
  readonly applyExperiment: (messageId: string, action: ValidatedExperimentAction) => void;
  readonly undoExperiment: (messageId: string) => void;
  readonly canUndoExperiment: boolean;
  readonly isActionStale: (action: ValidatedExperimentAction) => boolean;
}

/**
 * Per-laboratory in-memory AI tutor state controller.
 * - Makes zero network requests on mount, open, or parameter changes.
 * - Guards against duplicate requests, stale responses, and aborts cleanly.
 * - Preserves an immutable snapshot summary on every answer.
 */
export function useTutor({
  snapshot,
  onApplyExperiment,
  onUndoExperiment,
  canUndoExperiment,
}: UseTutorOptions): UseTutorReturn {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<readonly TutorChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const requestEpochRef = useRef(0);
  const snapshotRef = useRef(snapshot);
  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  // Cancel any in-flight request on unmount.
  useEffect(() => {
    return () => {
      requestEpochRef.current += 1;
      abortRef.current?.abort();
    };
  }, []);

  const snapshotKey = useMemo(() => buildTutorSnapshotKey(snapshot), [snapshot]);
  const snapshotSummary = useMemo(() => buildTutorSnapshotSummary(snapshot), [snapshot]);

  const lastAssistantKey = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const m = messages[i];
      if (m.role === "assistant" && !m.error) return m.snapshotKey;
    }
    return null;
  }, [messages]);

  const contextChangedSinceLastAnswer =
    lastAssistantKey !== null && lastAssistantKey !== snapshotKey;

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  const cancel = useCallback(() => {
    requestEpochRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
  }, []);

  const clear = useCallback(() => {
    cancel();
    setMessages([]);
    setLastQuestion(null);
  }, [cancel]);

  const ask = useCallback(
    async (rawQuestion: string) => {
      const question = rawQuestion.trim();
      if (!question || isLoading) return;

      const currentSnapshot = snapshotRef.current;
      const reqSnapshotKey = buildTutorSnapshotKey(currentSnapshot);
      const reqSnapshotSummary = buildTutorSnapshotSummary(currentSnapshot);

      const history: TutorHistoryEntry[] = messages
        .filter((m) => !m.error)
        .slice(-TUTOR_LIMITS.maxHistoryMessages)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, TUTOR_LIMITS.maxHistoryMessageChars),
        }));

      const userMessage: TutorChatMessage = {
        id: makeId("u"),
        role: "user",
        content: question,
        createdAt: Date.now(),
        snapshotKey: reqSnapshotKey,
        snapshotSummary: reqSnapshotSummary,
      };

      setLastQuestion(question);
      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      const epoch = requestEpochRef.current + 1;
      requestEpochRef.current = epoch;

      const controller = new AbortController();
      abortRef.current = controller;
      const timeoutId = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

      try {
        const res = await fetch("/api/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            context: currentSnapshot,
            history,
          }),
          signal: controller.signal,
        });

        let payload: TutorApiResponse | null = null;
        try {
          payload = (await res.json()) as TutorApiResponse;
        } catch {
          payload = null;
        }

        if (requestEpochRef.current !== epoch) return;

        if (!res.ok || !payload || !payload.success) {
          const errorBody =
            payload && !payload.success
              ? payload.error
              : {
                  code: "REQUEST_FAILED",
                  message: "We couldn't get a response right now. Please try again.",
                  retryable: true,
                };

          setMessages((prev) => [
            ...prev,
            {
              id: makeId("a"),
              role: "assistant",
              content: errorBody.message,
              createdAt: Date.now(),
              snapshotKey: reqSnapshotKey,
              snapshotSummary: reqSnapshotSummary,
              error: errorBody,
            },
          ]);
          return;
        }

        setMessages((prev) => [
          ...prev,
          {
            id: makeId("a"),
            role: "assistant",
            content: payload.result.answer,
            createdAt: Date.now(),
            snapshotKey: reqSnapshotKey,
            snapshotSummary: reqSnapshotSummary,
            equations: payload.result.equations,
            experiment: payload.result.experiment,
            followUpQuestions: payload.result.followUpQuestions,
            groundedQuantities: payload.result.groundedQuantities,
            unitWarning: payload.result.unitWarning ?? null,
          },
        ]);
      } catch (err) {
        if (requestEpochRef.current !== epoch) return;
        const isAbort =
          typeof err === "object" &&
          err !== null &&
          "name" in err &&
          (err as { name: unknown }).name === "AbortError";

        setMessages((prev) => [
          ...prev,
          {
            id: makeId("a"),
            role: "assistant",
            content: isAbort
              ? "The request timed out before PaperPortal finished answering."
              : "Network error while contacting Ask PaperPortal. Check your connection and try again.",
            createdAt: Date.now(),
            snapshotKey: reqSnapshotKey,
            snapshotSummary: reqSnapshotSummary,
            error: {
              code: isAbort ? "TIMEOUT" : "NETWORK_ERROR",
              message: isAbort
                ? "The request timed out before PaperPortal finished answering."
                : "Network error while contacting Ask PaperPortal. Check your connection and try again.",
              retryable: true,
            },
          },
        ]);
      } finally {
        clearTimeout(timeoutId);
        if (requestEpochRef.current === epoch) {
          abortRef.current = null;
          setIsLoading(false);
        }
      }
    },
    [isLoading, messages]
  );

  const retry = useCallback(async () => {
    if (!lastQuestion || isLoading) return;
    await ask(lastQuestion);
  }, [ask, isLoading, lastQuestion]);

  const applyExperiment = useCallback(
    (messageId: string, action: ValidatedExperimentAction) => {
      if (isExperimentActionStale(action, snapshotKey)) return;
      const ok = onApplyExperiment(action);
      if (!ok) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, applied: true, undone: false } : m
        )
      );
    },
    [onApplyExperiment, snapshotKey]
  );

  const undoExperiment = useCallback(
    (messageId: string) => {
      onUndoExperiment();
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, applied: false, undone: true } : m))
      );
    },
    [onUndoExperiment]
  );

  const isActionStale = useCallback(
    (action: ValidatedExperimentAction) => isExperimentActionStale(action, snapshotKey),
    [snapshotKey]
  );

  return {
    isOpen,
    open,
    close,
    toggle,
    messages,
    isLoading,
    lastQuestion,
    snapshotKey,
    snapshotSummary,
    contextChangedSinceLastAnswer,
    ask,
    cancel,
    retry,
    clear,
    applyExperiment,
    undoExperiment,
    canUndoExperiment,
    isActionStale,
  };
}
