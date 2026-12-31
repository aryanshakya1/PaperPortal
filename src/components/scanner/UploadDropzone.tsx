"use client";

import { useRef, useState, type DragEvent } from "react";
import { AlertCircle, ClipboardPaste, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ACCEPT_ATTRIBUTE } from "@/lib/scanner";

interface UploadDropzoneProps {
  readonly isDecoding: boolean;
  readonly errorMessage: string | null;
  readonly onFileSelect: (file: File) => void;
  readonly onMultipleFilesError: () => void;
  readonly onClearError: () => void;
  readonly onTrySample?: () => void;
}

export function UploadDropzone({
  isDecoding,
  errorMessage,
  onFileSelect,
  onMultipleFilesError,
  onClearError,
  onTrySample,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const openPicker = () => {
    inputRef.current?.click();
  };

  const handleInputChange = () => {
    const input = inputRef.current;
    const files = input?.files;
    if (!files || files.length === 0) return;
    if (files.length > 1) {
      onMultipleFilesError();
    } else {
      onFileSelect(files[0]);
    }
    // Reset value so re-selecting the exact same file fires onChange again.
    input.value = "";
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;
    if (files.length > 1) {
      onMultipleFilesError();
      return;
    }
    onFileSelect(files[0]);
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex min-h-[290px] flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-6 py-10 text-center transition-colors sm:min-h-[330px] ${
          isDragging
            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
            : "border-slate-300 bg-[var(--surface)] hover:border-blue-300"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          onChange={handleInputChange}
          className="sr-only"
          aria-label="Choose a physics diagram image file"
        />

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-200 bg-[var(--accent-soft)]">
          <Upload className="h-6 w-6 text-[var(--accent)]" aria-hidden="true" />
        </div>

        <h2 className="mt-4 font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
          {isDecoding ? "Opening image…" : "Drop your diagram here"}
        </h2>

        <p className="mt-1.5 max-w-sm text-sm text-[var(--text-secondary)]">
          Supports JPEG, PNG, or WebP images up to 10 MB (200×200 px minimum).
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Button
            variant="primary"
            size="md"
            onClick={openPicker}
            disabled={isDecoding}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Browse files
          </Button>
          {onTrySample && (
            <Button
              variant="secondary"
              size="md"
              onClick={onTrySample}
              disabled={isDecoding}
            >
              Try a sample sketch
            </Button>
          )}
        </div>

        <p className="mt-4 hidden items-center gap-1.5 text-xs text-[var(--text-secondary)] sm:inline-flex">
          <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
          Paste an image with Ctrl+V or Command+V
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{errorMessage}</span>
          </span>
          <button
            type="button"
            onClick={onClearError}
            className="shrink-0 text-xs font-semibold text-red-700 underline underline-offset-2 hover:text-red-900"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
