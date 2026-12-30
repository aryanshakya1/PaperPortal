"use client";

import { useCallback } from "react";
import { decodeImageBitmap, prepareSketchImage } from "@/lib/scanner/image-processing";
import {
  validateSourceDimensions,
  type ImageEditState,
  type PreparedSketch,
  type ScanSource,
  type SourceImageMetadata,
} from "@/lib/scanner";

export function useImageProcessor() {
  const decodeAndValidate = useCallback(
    async (
      blob: Blob,
      source: ScanSource,
      originalFileName?: string
    ): Promise<SourceImageMetadata> => {
      let bitmap: ImageBitmap;
      try {
        bitmap = await decodeImageBitmap(blob);
      } catch {
        throw new Error("This file could not be opened as an image.");
      }

      try {
        const result = validateSourceDimensions(bitmap.width, bitmap.height);
        if (!result.success) {
          throw new Error(result.error.message);
        }

        return {
          width: result.data.width,
          height: result.data.height,
          sizeBytes: blob.size,
          mimeType: blob.type || "image/jpeg",
          source,
          originalFileName,
        };
      } finally {
        bitmap.close();
      }
    },
    []
  );

  const processSketch = useCallback(
    async (
      sourceBlob: Blob,
      source: ScanSource,
      edits: ImageEditState,
      originalFileName?: string
    ): Promise<PreparedSketch> => {
      return prepareSketchImage(sourceBlob, {
        source,
        originalFileName,
        edits,
      });
    },
    []
  );

  return {
    decodeAndValidate,
    processSketch,
  };
}
