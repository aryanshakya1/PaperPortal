"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Camera, RefreshCw, SwitchCamera, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCamera } from "@/hooks/useCamera";

interface CameraCaptureProps {
  readonly autoStart?: boolean;
  readonly onCapture: (blob: Blob) => void;
  readonly onSwitchToUpload: () => void;
}

export function CameraCapture({
  autoStart = false,
  onCapture,
  onSwitchToUpload,
}: CameraCaptureProps) {
  const {
    videoRef,
    status,
    error,
    videoReady,
    canSwitchCamera,
    startCamera,
    stopCamera,
    switchCamera,
    capturePhoto,
    handleVideoLoadedMetadata,
  } = useCamera();

  const [isCapturing, setIsCapturing] = useState(false);

  // Only auto-start when explicitly triggered by a Retake action inside camera mode.
  useEffect(() => {
    if (autoStart) {
      void startCamera();
    }
  }, [autoStart, startCamera]);

  const handleCaptureClick = async () => {
    if (isCapturing || !videoReady) return;
    setIsCapturing(true);
    try {
      const blob = await capturePhoto();
      if (blob) {
        stopCamera();
        onCapture(blob);
      }
    } finally {
      setIsCapturing(false);
    }
  };

  if (status === "idle") {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-xs sm:min-h-[340px]">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-200 bg-[var(--accent-soft)]">
          <Camera className="h-6 w-6 text-[var(--accent)]" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
          Use your camera
        </h2>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
          Camera access is only requested when you tap the button below. Audio is never recorded.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Button variant="primary" size="md" onClick={() => void startCamera()}>
            <Camera className="h-4 w-4" aria-hidden="true" />
            Start camera
          </Button>
          <Button variant="secondary" size="md" onClick={onSwitchToUpload}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            Upload instead
          </Button>
        </div>
      </div>
    );
  }

  if (status === "error" && error) {
    return (
      <div
        role="alert"
        className="flex min-h-[300px] flex-col items-center justify-center rounded-[16px] border border-red-200 bg-[var(--surface)] p-6 text-center shadow-xs sm:min-h-[340px]"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50">
          <AlertCircle className="h-6 w-6 text-red-600" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-[family-name:var(--font-display)] text-base font-semibold text-[var(--text-primary)]">
          Camera unavailable
        </h2>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
          {error.message}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Button variant="primary" size="sm" onClick={() => void startCamera()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
          <Button variant="secondary" size="sm" onClick={onSwitchToUpload}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            Upload an image
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[16px] border border-[#1E2D45] bg-[#0B1220] shadow-xs">
      {/* Top status strip */}
      <div className="flex items-center justify-between border-b border-[#1E2D45] bg-[#0F1A2E] px-4 py-2.5">
        <span className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-xs font-medium text-slate-200">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "active" && videoReady ? "bg-[#10B981]" : "bg-[#FBBF24]"
            }`}
            aria-hidden="true"
          />
          {status === "requesting"
            ? "Waiting for permission…"
            : videoReady
            ? "Camera active"
            : "Starting preview…"}
        </span>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onSwitchToUpload();
          }}
          className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-300 hover:bg-[#17253F] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Cancel
        </button>
      </div>

      {/* Live preview surface with static framing guides */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-black sm:aspect-[16/10]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          onLoadedMetadata={handleVideoLoadedMetadata}
          aria-label="Live camera preview for positioning your physics diagram"
          className="h-full w-full object-contain"
        />

        {/* Static framing guides (no fake auto-detection) */}
        <div className="pointer-events-none absolute inset-6 sm:inset-8" aria-hidden="true">
          <span className="absolute left-0 top-0 h-6 w-6 rounded-tl-md border-l-2 border-t-2 border-sky-400/80" />
          <span className="absolute right-0 top-0 h-6 w-6 rounded-tr-md border-r-2 border-t-2 border-sky-400/80" />
          <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-md border-b-2 border-l-2 border-sky-400/80" />
          <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br-md border-b-2 border-r-2 border-sky-400/80" />
        </div>
      </div>

      {/* Bottom capture controls */}
      <div className="flex flex-col gap-3 border-t border-[#1E2D45] bg-[#0F1A2E] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-300">
          Position your diagram inside the frame. Avoid shadows and glare.
        </p>

        <div className="flex items-center justify-end gap-2">
          {canSwitchCamera && (
            <Button
              variant="simSecondary"
              size="sm"
              onClick={() => void switchCamera()}
              aria-label="Switch camera"
            >
              <SwitchCamera className="h-4 w-4" aria-hidden="true" />
              Switch
            </Button>
          )}
          <Button
            variant="simPrimary"
            size="md"
            onClick={() => void handleCaptureClick()}
            disabled={!videoReady || isCapturing}
            className="min-w-[120px]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            {isCapturing ? "Capturing…" : "Capture"}
          </Button>
        </div>
      </div>
    </div>
  );
}
