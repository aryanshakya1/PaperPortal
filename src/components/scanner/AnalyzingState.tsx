"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { PreparedSketch } from "@/lib/scanner";

interface AnalyzingStateProps {
  readonly prepared: PreparedSketch;
  readonly stageLabel: string;
  readonly onCancel: () => void;
}

export function AnalyzingState({ prepared, stageLabel, onCancel }: AnalyzingStateProps) {
  const previewUrl = useMemo(() => URL.createObjectURL(prepared.blob), [prepared.blob]);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedSec((Date.now() - start) / 1000);
    }, 200);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className="overflow-hidden rounded-[16px] border border-[#1E2D45] bg-[var(--sim-bg)] shadow-sm"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#1E2D45] bg-[#0F1A2E] px-4 py-3">
        <span className="inline-flex min-w-0 items-center gap-2 text-xs font-medium text-sky-200">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-400" aria-hidden="true" />
          <span className="truncate">{stageLabel}</span>
          <span className="shrink-0 font-[family-name:var(--font-mono)] text-[11px] tabular-nums text-slate-400">
            {elapsedSec.toFixed(1)}s
          </span>
        </span>
        <Button variant="simSecondary" size="sm" onClick={onCancel}>
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Cancel
        </Button>
      </div>

      <div className="p-5 sm:p-6">
        <div className="relative mx-auto flex aspect-[16/10] max-w-lg items-center justify-center overflow-hidden rounded-[12px] border border-[#1E2D45] bg-[#070D18]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Diagram being analyzed by Gemini"
            className="h-full w-full object-contain opacity-80"
          />
          {/* Subtle static scan highlight respecting reduced motion */}
          <div
            className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-sky-400/90 to-transparent shadow-[0_0_16px_2px_rgba(56,189,248,0.45)] motion-safe:animate-pulse"
            aria-hidden="true"
          />
        </div>

        <p className="mt-4 text-center text-xs text-slate-300">
          Your prepared image was sent to Google Gemini to identify the experiment and its parameters.
        </p>
      </div>
    </div>
  );
}
