import { AlertCircle, ArrowUpRight, Pencil, RefreshCw, Upload } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import type { AnalyzeApiError } from "@/lib/recognition/types";

interface RecognitionErrorProps {
  readonly error: AnalyzeApiError;
  readonly onRetry: () => void;
  readonly onEditImage: () => void;
  readonly onReplaceImage: () => void;
}

export function RecognitionError({
  error,
  onRetry,
  onEditImage,
  onReplaceImage,
}: RecognitionErrorProps) {
  return (
    <div
      role="alert"
      className="overflow-hidden rounded-[16px] border border-red-200 bg-[var(--surface)] shadow-xs"
    >
      <div className="flex items-start gap-3 border-b border-red-100 bg-red-50/70 px-5 py-4">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-sm font-semibold text-red-950">
            Could not analyze diagram
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-red-800">
            {error.message}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          {error.retryable && (
            <Button variant="primary" size="sm" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={onEditImage}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit image
          </Button>
          <Button variant="ghost" size="sm" onClick={onReplaceImage}>
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Replace
          </Button>
        </div>

        <ButtonLink href="/lab/projectile" variant="secondary" size="sm">
          Open manual lab
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </ButtonLink>
      </div>
    </div>
  );
}
