import { SCANNER_LIMITS } from "./constants";
import {
  applyRotationToDimensions,
  calculateOutputDimensions,
  normalizedCropToPixels,
} from "./crop";
import type { ImageEditState, PreparedSketch, ScanSource } from "./types";
import { validateSourceDimensions } from "./validation";

export interface PrepareSketchOptions {
  readonly source: ScanSource;
  readonly originalFileName?: string;
  readonly edits: ImageEditState;
}

/**
 * Applies modest, deterministic readability enhancement directly to RGBA pixels.
 * Preserves colored ink annotations while gently lifting faint pencil strokes.
 */
function applyReadabilityEnhancement(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  grayscale: boolean
): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Gentle contrast (1.22) + subtle brightness lift (+10)
  const contrast = 1.22;
  const brightness = 10;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (grayscale) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum;
      g = lum;
      b = lum;
    }

    r = (r - 128) * contrast + 128 + brightness;
    g = (g - 128) * contrast + 128 + brightness;
    b = (b - 128) * contrast + 128 + brightness;

    data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }

  ctx.putImageData(imageData, 0, 0);
}

function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Could not encode the prepared image."));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      quality
    );
  });
}

/**
 * Decodes an image Blob using browser orientation correction when available.
 * Callers must close the returned ImageBitmap when finished.
 */
export async function decodeImageBitmap(blob: Blob): Promise<ImageBitmap> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob, { imageOrientation: "from-image" });
    } catch {
      return await createImageBitmap(blob);
    }
  }
  throw new Error("Image decoding is not supported in this browser.");
}

/**
 * Runs the non-lossy local image preparation pipeline from the original source Blob:
 * 1. Decode with orientation correction
 * 2. Validate dimensions
 * 3. Rotate on an offscreen canvas (flattened onto white)
 * 4. Crop using normalized coordinates relative to the rotated image
 * 5. Resize preserving aspect ratio (max 1600px longest side)
 * 6. Apply optional readability enhancement / grayscale
 * 7. Encode a fresh metadata-free JPEG Blob targeting <= 1.5 MB
 */
export async function prepareSketchImage(
  sourceBlob: Blob,
  options: PrepareSketchOptions
): Promise<PreparedSketch> {
  const bitmap = await decodeImageBitmap(sourceBlob);

  try {
    const validation = validateSourceDimensions(bitmap.width, bitmap.height);
    if (!validation.success) {
      throw new Error(validation.error.message);
    }

    const rotatedDims = applyRotationToDimensions(
      { width: bitmap.width, height: bitmap.height },
      options.edits.rotation
    );

    const rotatedCanvas = document.createElement("canvas");
    rotatedCanvas.width = rotatedDims.width;
    rotatedCanvas.height = rotatedDims.height;
    const rCtx = rotatedCanvas.getContext("2d");
    if (!rCtx) {
      throw new Error("Canvas 2D context is unavailable.");
    }

    // Flatten transparency onto clean paper white.
    rCtx.fillStyle = "#FFFFFF";
    rCtx.fillRect(0, 0, rotatedCanvas.width, rotatedCanvas.height);

    rCtx.save();
    rCtx.translate(rotatedCanvas.width / 2, rotatedCanvas.height / 2);
    rCtx.rotate((options.edits.rotation * Math.PI) / 180);
    rCtx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    rCtx.restore();

    const cropPixels = normalizedCropToPixels(options.edits.crop, rotatedDims);
    const outDims = calculateOutputDimensions(
      cropPixels.width,
      cropPixels.height,
      SCANNER_LIMITS.maxOutputSidePx
    );

    const outputCanvas = document.createElement("canvas");
    outputCanvas.width = outDims.width;
    outputCanvas.height = outDims.height;
    const oCtx = outputCanvas.getContext("2d");
    if (!oCtx) {
      throw new Error("Canvas 2D context is unavailable.");
    }

    oCtx.fillStyle = "#FFFFFF";
    oCtx.fillRect(0, 0, outDims.width, outDims.height);
    oCtx.drawImage(
      rotatedCanvas,
      cropPixels.x,
      cropPixels.y,
      cropPixels.width,
      cropPixels.height,
      0,
      0,
      outDims.width,
      outDims.height
    );

    // Release intermediate canvas memory immediately.
    rotatedCanvas.width = 0;
    rotatedCanvas.height = 0;

    if (options.edits.enhanced || options.edits.grayscale) {
      applyReadabilityEnhancement(oCtx, outDims.width, outDims.height, options.edits.grayscale);
    }

    // Bounded compression backoff to stay within target output size (~1.5 MB).
    let quality: number = SCANNER_LIMITS.initialJpegQuality;
    let blob = await canvasToJpegBlob(outputCanvas, quality);

    while (
      blob.size > SCANNER_LIMITS.targetOutputSizeBytes &&
      quality > SCANNER_LIMITS.minJpegQuality
    ) {
      quality = Math.max(
        SCANNER_LIMITS.minJpegQuality,
        Number((quality - SCANNER_LIMITS.qualityStep).toFixed(2))
      );
      blob = await canvasToJpegBlob(outputCanvas, quality);
    }

    // One bounded resolution step-down if still above target after quality floor.
    let finalWidth = outDims.width;
    let finalHeight = outDims.height;
    if (
      blob.size > SCANNER_LIMITS.targetOutputSizeBytes &&
      Math.max(finalWidth, finalHeight) > 1200
    ) {
      const scaled = calculateOutputDimensions(finalWidth, finalHeight, 1200);
      const smallerCanvas = document.createElement("canvas");
      smallerCanvas.width = scaled.width;
      smallerCanvas.height = scaled.height;
      const sCtx = smallerCanvas.getContext("2d");
      if (sCtx) {
        sCtx.fillStyle = "#FFFFFF";
        sCtx.fillRect(0, 0, scaled.width, scaled.height);
        sCtx.drawImage(outputCanvas, 0, 0, scaled.width, scaled.height);
        blob = await canvasToJpegBlob(smallerCanvas, quality);
        finalWidth = scaled.width;
        finalHeight = scaled.height;
        smallerCanvas.width = 0;
        smallerCanvas.height = 0;
      }
    }

    outputCanvas.width = 0;
    outputCanvas.height = 0;

    return {
      blob,
      mimeType: "image/jpeg",
      width: finalWidth,
      height: finalHeight,
      sizeBytes: blob.size,
      source: options.source,
      originalFileName: options.originalFileName,
    };
  } finally {
    bitmap.close();
  }
}

/**
 * Renders a lightweight transformed preview canvas onto a Blob for live editor feedback
 * without mutating the original source Blob.
 */
export async function renderEditorPreviewBlob(
  sourceBlob: Blob,
  edits: ImageEditState
): Promise<Blob> {
  const prepared = await prepareSketchImage(sourceBlob, {
    source: "upload",
    edits,
  });
  return prepared.blob;
}
