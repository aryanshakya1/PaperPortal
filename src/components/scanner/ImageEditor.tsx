"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Camera,
  Contrast,
  Crop,
  Loader2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ImageCropper } from "@/components/scanner/ImageCropper";
import {
  applyRotationToDimensions,
  DEFAULT_EDIT_STATE,
  formatFileSize,
  FULL_CROP,
  type ImageEditState,
  type NormalizedCropRect,
  type SourceImageMetadata,
} from "@/lib/scanner";
import { renderEditorPreviewBlob } from "@/lib/scanner/image-processing";

interface ImageEditorProps {
  readonly sourceBlob: Blob;
  readonly sourceMeta: SourceImageMetadata;
  readonly edits: ImageEditState;
  readonly isProcessing: boolean;
  readonly errorMessage: string | null;
  readonly onRotateCW: () => void;
  readonly onRotateCCW: () => void;
  readonly onSetCrop: (crop: NormalizedCropRect) => void;
  readonly onToggleEnhance: () => void;
  readonly onToggleGrayscale: () => void;
  readonly onRestoreOriginal: () => void;
  readonly onPrepare: () => void;
  readonly onReplace: () => void;
  readonly onRetake: () => void;
}

export function ImageEditor({
  sourceBlob,
  sourceMeta,
  edits,
  isProcessing,
  errorMessage,
  onRotateCW,
  onRotateCCW,
  onSetCrop,
  onToggleEnhance,
  onToggleGrayscale,
  onRestoreOriginal,
  onPrepare,
  onReplace,
  onRetake,
}: ImageEditorProps) {
  const [cropping, setCropping] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rotatedFullUrl, setRotatedFullUrl] = useState<string | null>(null);

  // Build non-lossy preview from original source whenever edits change.
  useEffect(() => {
    let active = true;
    let url: string | null = null;

    void renderEditorPreviewBlob(sourceBlob, edits).then((blob) => {
      if (!active) return;
      url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    });

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [sourceBlob, edits]);

  // Build full uncropped rotated preview strictly when entering Crop mode.
  useEffect(() => {
    if (!cropping) return;
    let active = true;
    let url: string | null = null;

    void renderEditorPreviewBlob(sourceBlob, {
      ...edits,
      crop: FULL_CROP,
    }).then((blob) => {
      if (!active) return;
      url = URL.createObjectURL(blob);
      setRotatedFullUrl(url);
    });

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [cropping, sourceBlob, edits]);

  const rotatedDims = useMemo(
    () =>
      applyRotationToDimensions(
        { width: sourceMeta.width, height: sourceMeta.height },
        edits.rotation
      ),
    [sourceMeta.width, sourceMeta.height, edits.rotation]
  );

  const hasEdits =
    edits.rotation !== DEFAULT_EDIT_STATE.rotation ||
    edits.enhanced !== DEFAULT_EDIT_STATE.enhanced ||
    edits.grayscale !== DEFAULT_EDIT_STATE.grayscale ||
    edits.crop.x !== 0 ||
    edits.crop.y !== 0 ||
    edits.crop.width !== 1 ||
    edits.crop.height !== 1;

  const isCropped =
    edits.crop.x > 0 || edits.crop.y > 0 || edits.crop.width < 1 || edits.crop.height < 1;

  return (
    <div className="overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-xs">
      {/* Metadata strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg)]/60 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-[family-name:var(--font-mono)] text-[11px] tabular-nums text-[var(--text-secondary)]">
          <span>
            {sourceMeta.width} × {sourceMeta.height} px
          </span>
          <span>{formatFileSize(sourceMeta.sizeBytes)}</span>
          <span className="uppercase">{sourceMeta.mimeType.replace("image/", "")}</span>
          <span className="capitalize">Source: {sourceMeta.source}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {sourceMeta.source === "camera" && (
            <button
              type="button"
              onClick={onRetake}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-white px-2 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
            >
              <Camera className="h-3 w-3" aria-hidden="true" />
              Retake
            </button>
          )}
          <button
            type="button"
            onClick={onReplace}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-white px-2 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
          >
            <Upload className="h-3 w-3" aria-hidden="true" />
            Replace
          </button>
        </div>
      </div>

      {/* Preview or Cropper */}
      <div className="p-4">
        {cropping && rotatedFullUrl ? (
          <ImageCropper
            imageUrl={rotatedFullUrl}
            imageDimensions={rotatedDims}
            initialCrop={edits.crop}
            onApply={(crop) => {
              onSetCrop(crop);
              setCropping(false);
            }}
            onCancel={() => setCropping(false)}
          />
        ) : (
          <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[12px] border border-[#1E2D45] bg-[#0B1220] sm:aspect-[16/10]">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Preview of your selected physics diagram"
                className="h-full w-full object-contain"
              />
            ) : (
              <Loader2 className="h-6 w-6 animate-spin text-sky-400" aria-label="Rendering preview" />
            )}

            {(edits.enhanced || edits.grayscale || edits.rotation !== 0 || isCropped) && (
              <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
                {edits.rotation !== 0 && (
                  <span className="rounded bg-[#0B1220]/85 px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-slate-200">
                    {edits.rotation}°
                  </span>
                )}
                {isCropped && (
                  <span className="rounded bg-[#0B1220]/85 px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-sky-300">
                    Cropped
                  </span>
                )}
                {edits.enhanced && (
                  <span className="rounded bg-[#0B1220]/85 px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-teal-300">
                    Enhanced
                  </span>
                )}
                {edits.grayscale && (
                  <span className="rounded bg-[#0B1220]/85 px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-slate-200">
                    Grayscale
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMessage}
          </p>
        )}

        {/* Editing toolbar */}
        {!cropping && (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant="secondary" size="sm" onClick={onRotateCCW} title="Rotate 90° counterclockwise">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Left
              </Button>
              <Button variant="secondary" size="sm" onClick={onRotateCW} title="Rotate 90° clockwise">
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                Right
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setCropping(true)}>
                <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                Crop
              </Button>
              <Button
                variant={edits.enhanced ? "primary" : "secondary"}
                size="sm"
                aria-pressed={edits.enhanced}
                onClick={onToggleEnhance}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Enhance
              </Button>
              <Button
                variant={edits.grayscale ? "primary" : "secondary"}
                size="sm"
                aria-pressed={edits.grayscale}
                onClick={onToggleGrayscale}
              >
                <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
                B&amp;W
              </Button>
              {hasEdits && (
                <Button variant="ghost" size="sm" onClick={onRestoreOriginal}>
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Restore
                </Button>
              )}
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={onPrepare}
              disabled={isProcessing}
              className="shrink-0"
            >
              {isProcessing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isProcessing ? "Preparing…" : "Prepare image"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
