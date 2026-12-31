"use client";

import { useEffect, useMemo } from "react";
import { ArrowUpRight, CheckCircle2, Download, Pencil, ScanLine, Upload } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { formatFileSize, type PreparedSketch } from "@/lib/scanner";

interface PreparedImageSummaryProps {
  readonly prepared: PreparedSketch;
  readonly onAnalyze: () => void;
  readonly onEdit: () => void;
  readonly onReplace: () => void;
  readonly isAnalyzing?: boolean;
}

export function PreparedImageSummary({
  prepared,
  onAnalyze,
  onEdit,
  onReplace,
  isAnalyzing = false,
}: PreparedImageSummaryProps) {
  const previewUrl = useMemo(() => URL.createObjectURL(prepared.blob), [prepared.blob]);

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleDownload = () => {
    const anchor = document.createElement("a");
    anchor.href = previewUrl;
    anchor.download = "paperportal-prepared-sketch.jpg";
    anchor.click();
  };

  return (
    <div
      className="overflow-hidden rounded-[16px] border border-emerald-200 bg-[var(--surface)] shadow-xs"
      aria-live="polite"
    >
      {/* Header banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--success)]" aria-hidden="true" />
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-sm font-semibold text-emerald-950">
              Image prepared
            </h2>
            <p className="text-xs text-emerald-800">
              Your diagram is ready for recognition.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-medium text-emerald-800">
          JPEG · Ready
        </span>
      </div>

      {/* Preview */}
      <div className="p-4">
        <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[12px] border border-[#1E2D45] bg-[#0B1220] sm:aspect-[16/10]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Prepared physics diagram ready for recognition"
            className="h-full w-full object-contain"
          />
        </div>

        {/* Metadata */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Dimensions</div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]">
              {prepared.width} × {prepared.height} px
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">File size</div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]">
              {formatFileSize(prepared.sizeBytes)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Format</div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] font-semibold uppercase text-[var(--text-primary)]">
              JPEG
            </div>
          </div>
        </div>

        {/* Clear Gemini privacy disclosure before user clicks Analyze */}
        <p className="mt-3 rounded-[10px] border border-blue-200/70 bg-[var(--accent-soft)]/55 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          Your prepared image will be sent to Google Gemini to identify the experiment and its
          parameters when you click <strong className="font-semibold text-[var(--text-primary)]">Analyze diagram</strong>.
        </p>

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="md"
              onClick={onAnalyze}
              disabled={isAnalyzing}
            >
              <ScanLine className="h-4 w-4" aria-hidden="true" />
              Analyze diagram
            </Button>
            <Button variant="secondary" size="sm" onClick={onEdit} disabled={isAnalyzing}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit image
            </Button>
            <Button variant="secondary" size="sm" onClick={onReplace} disabled={isAnalyzing}>
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Replace
            </Button>
            <Button variant="ghost" size="sm" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download
            </Button>
          </div>

          <ButtonLink href="/lab/projectile" variant="ghost" size="sm">
            Manual lab
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
