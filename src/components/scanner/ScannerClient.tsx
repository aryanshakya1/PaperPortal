"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { Camera, Upload } from "lucide-react";
import { ScannerHeader } from "@/components/scanner/ScannerHeader";
import { UploadDropzone } from "@/components/scanner/UploadDropzone";
import { CameraCapture } from "@/components/scanner/CameraCapture";
import { ImageEditor } from "@/components/scanner/ImageEditor";
import { PreparedImageSummary } from "@/components/scanner/PreparedImageSummary";
import { ScannerTips } from "@/components/scanner/ScannerTips";
import { SampleSketches } from "@/components/scanner/SampleSketches";
import { useImageProcessor } from "@/hooks/useImageProcessor";
import type { SampleSketchConfig } from "@/config/sample-sketches";
import {
  INITIAL_SCANNER_STATE,
  scannerReducer,
  validateImageFile,
  type ScanSource,
} from "@/lib/scanner";

export function ScannerClient() {
  const [state, dispatch] = useReducer(scannerReducer, INITIAL_SCANNER_STATE);
  const [autoStartCamera, setAutoStartCamera] = useState(false);
  const operationIdRef = useRef<number>(0);

  const { decodeAndValidate, processSketch } = useImageProcessor();

  const nextOperationId = useCallback(() => {
    operationIdRef.current += 1;
    return operationIdRef.current;
  }, []);

  const ingestImageBlob = useCallback(
    async (blob: Blob, source: ScanSource, originalFileName?: string) => {
      const validation = validateImageFile({
        size: blob.size,
        type: blob.type,
        name: originalFileName,
      });

      const opId = nextOperationId();
      if (!validation.success) {
        dispatch({ type: "DECODE_ERROR", operationId: opId, message: validation.error.message });
        return;
      }

      dispatch({ type: "START_DECODE", operationId: opId });

      try {
        const metadata = await decodeAndValidate(blob, source, originalFileName);
        dispatch({
          type: "DECODE_SUCCESS",
          operationId: opId,
          blob,
          metadata,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "This file could not be opened as an image.";
        dispatch({ type: "DECODE_ERROR", operationId: opId, message });
      }
    },
    [decodeAndValidate, nextOperationId]
  );

  // Global clipboard paste listener (Ctrl+V / Cmd+V) preserving text input paste.
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || target?.isContentEditable) {
        return;
      }

      const items = event.clipboardData?.items;
      if (!items || items.length === 0) return;

      for (const item of Array.from(items)) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            void ingestImageBlob(file, "clipboard", file.name || "pasted-image");
            return;
          }
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [ingestImageBlob]);

  const handleSampleSelect = useCallback(
    async (sample: SampleSketchConfig) => {
      const opId = nextOperationId();
      dispatch({ type: "START_DECODE", operationId: opId });

      try {
        const response = await fetch(sample.imagePath);
        if (!response.ok) {
          throw new Error("Could not load the sample diagram.");
        }
        const blob = await response.blob();
        const metadata = await decodeAndValidate(blob, "sample", sample.fileName);
        dispatch({
          type: "DECODE_SUCCESS",
          operationId: opId,
          blob,
          metadata,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Could not load the sample diagram.";
        dispatch({ type: "DECODE_ERROR", operationId: opId, message });
      }
    },
    [decodeAndValidate, nextOperationId]
  );

  const handlePrepareImage = useCallback(async () => {
    if (!state.sourceBlob || !state.sourceMeta) return;
    const opId = nextOperationId();
    dispatch({ type: "START_PROCESS", operationId: opId });

    try {
      const prepared = await processSketch(
        state.sourceBlob,
        state.sourceMeta.source,
        state.edits,
        state.sourceMeta.originalFileName
      );
      dispatch({ type: "PROCESS_SUCCESS", operationId: opId, prepared });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to prepare this image.";
      dispatch({ type: "PROCESS_ERROR", operationId: opId, message });
    }
  }, [nextOperationId, processSketch, state.edits, state.sourceBlob, state.sourceMeta]);

  const handleSwitchMode = (mode: "upload" | "camera") => {
    setAutoStartCamera(false);
    dispatch({ type: "SET_MODE", mode });
  };

  const handleRetake = () => {
    setAutoStartCamera(true);
    dispatch({ type: "RETAKE_CAMERA", operationId: nextOperationId() });
  };

  const isInEditorOrPrepared =
    (state.status === "editing" || state.status === "processing" || state.status === "prepared") &&
    state.sourceBlob !== null &&
    state.sourceMeta !== null;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)]">
      <ScannerHeader />

      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Bring your sketch to life.
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)] sm:text-[15px]">
              Capture a handwritten physics diagram or upload an image.
            </p>
          </div>

          {/* Mode selector (shown when not actively reviewing a prepared image) */}
          {!isInEditorOrPrepared && (
            <div
              role="tablist"
              aria-label="Image input method"
              className="inline-flex w-fit rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={state.mode === "upload"}
                onClick={() => handleSwitchMode("upload")}
                className={`inline-flex items-center gap-2 rounded-[9px] px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  state.mode === "upload"
                    ? "bg-[var(--accent)] text-white shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload image
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={state.mode === "camera"}
                onClick={() => handleSwitchMode("camera")}
                className={`inline-flex items-center gap-2 rounded-[9px] px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  state.mode === "camera"
                    ? "bg-[var(--accent)] text-white shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                Camera
              </button>
            </div>
          )}
        </div>

        {/* Main 2-column scanner workspace */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-8">
            {state.status === "prepared" && state.prepared ? (
              <PreparedImageSummary
                prepared={state.prepared}
                onEdit={() => dispatch({ type: "EDIT_PREPARED" })}
                onReplace={() => dispatch({ type: "REPLACE_IMAGE" })}
              />
            ) : (state.status === "editing" || state.status === "processing") &&
              state.sourceBlob &&
              state.sourceMeta ? (
              <ImageEditor
                sourceBlob={state.sourceBlob}
                sourceMeta={state.sourceMeta}
                edits={state.edits}
                isProcessing={state.status === "processing"}
                errorMessage={state.errorMessage}
                onRotateCW={() => dispatch({ type: "ROTATE_CW" })}
                onRotateCCW={() => dispatch({ type: "ROTATE_CCW" })}
                onSetCrop={(crop) => dispatch({ type: "SET_CROP", crop })}
                onToggleEnhance={() => dispatch({ type: "TOGGLE_ENHANCE" })}
                onToggleGrayscale={() => dispatch({ type: "TOGGLE_GRAYSCALE" })}
                onRestoreOriginal={() => dispatch({ type: "RESTORE_ORIGINAL" })}
                onPrepare={() => void handlePrepareImage()}
                onReplace={() => dispatch({ type: "REPLACE_IMAGE" })}
                onRetake={handleRetake}
              />
            ) : state.mode === "camera" ? (
              <CameraCapture
                autoStart={autoStartCamera}
                onCapture={(blob) => void ingestImageBlob(blob, "camera", "camera-capture.jpg")}
                onSwitchToUpload={() => handleSwitchMode("upload")}
              />
            ) : (
              <UploadDropzone
                isDecoding={state.status === "decoding"}
                errorMessage={state.errorMessage}
                onFileSelect={(file) => void ingestImageBlob(file, "upload", file.name)}
                onMultipleFilesError={() =>
                  dispatch({
                    type: "DECODE_ERROR",
                    operationId: nextOperationId(),
                    message: "Please select only one image at a time.",
                  })
                }
                onClearError={() => dispatch({ type: "CLEAR_ERROR" })}
              />
            )}
          </div>

          <div className="lg:col-span-4">
            <ScannerTips />
          </div>
        </div>

        {/* Original sample diagrams */}
        <SampleSketches
          disabled={state.status === "decoding" || state.status === "processing"}
          onSelect={(sample) => void handleSampleSelect(sample)}
        />
      </main>
    </div>
  );
}
