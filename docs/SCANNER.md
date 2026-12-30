# PaperPortal — Sketch Scanner & Local Image Processing

This document describes the browser-only scientific diagram scanner implemented at `/scan`.

## Purpose

The scanner lets students upload, drop, paste, capture with a live camera, or pick an original sample diagram and prepare a clean, metadata-free JPEG Blob ready for future multimodal diagram recognition (Phase 05). No images leave the user's device during Phase 04.

## Supported Input Formats & Limits

| Rule | Limit |
| --- | --- |
| Supported MIME types | `image/jpeg`, `image/png`, `image/webp` |
| Rejected formats | Empty files, SVG uploads, HEIC/HEIF (with conversion guidance), non-images |
| Maximum file size | `10 MB` |
| Minimum decoded dimensions | `200 × 200 px` |
| Maximum decoded resolution | `24 MP` (24,000,000 pixels) |
| Output longest side | `1600 px` (no upscaling of smaller valid images) |
| Output format | Fresh Canvas-encoded `image/jpeg` (transparency flattened to white) |
| Initial JPEG quality | `0.88` (bounded backoff down to `0.56`, then single step to `1200 px` if > `1.5 MB`) |

## Camera Permissions & Privacy

- Camera access is **video-only** (`audio: false`) and requested **only** after explicit user interaction (`Start camera`).
- Uses `facingMode: { ideal: "environment" }` and `1920 × 1080` ideal resolution, with a fallback retry on `OverconstrainedError`.
- Device switching appears only when multiple video inputs are detected after permission is granted.
- All active `MediaStream` tracks stop immediately on capture, cancel, mode switch, tab hide, or component unmount. Stale permission requests that resolve after cancellation are stopped immediately.
- Helpful recovery messages handle `NotAllowedError`, `NotFoundError`, `NotReadableError`, `OverconstrainedError`, `SecurityError`, and insecure non-localhost origins.

## Non-Lossy Editing & Coordinate Mapping

- All edits (rotation, crop, contrast enhancement, grayscale) are applied non-destructively from the original `sourceBlob` so repeated edits never suffer cumulative JPEG degradation.
- Quarter-turn rotations (`0°`, `90°`, `180°`, `270°`) wrap cleanly; four clockwise rotations return to the original orientation.
- Normalized crop coordinates (`[0, 1]`) are computed relative to the **rotated** image dimensions via `computeContainedRect()` and `screenRectToNormalizedCrop()`, handling letterboxed `object-contain` display accurately.
- EXIF orientation is respected during `createImageBitmap(blob, { imageOrientation: "from-image" })`, and re-encoding via Canvas strips EXIF/GPS metadata automatically.

## Resource Cleanup

- Temporary `URL.createObjectURL()` previews are revoked in effect cleanups.
- `ImageBitmap` instances are explicitly closed in `finally` blocks.
- Intermediate canvas buffers are zeroed (`width = 0; height = 0`) after rendering.
- No user images are saved to `localStorage`, `IndexedDB`, cookies, or remote servers.

## PreparedSketch Contract (Phase 05 Handoff)

```ts
export interface PreparedSketch {
  readonly blob: Blob;
  readonly mimeType: "image/jpeg";
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number;
  readonly source: "upload" | "camera" | "clipboard" | "sample";
  readonly originalFileName?: string;
}
```

Phase 05 will submit `prepared.blob` to a server-side Next.js Route Handler for Gemini multimodal analysis.

## Known Limitations

- HEIC/HEIF photos (common on iOS when not converted by the browser) are rejected with clear guidance to export as JPEG/PNG/WebP.
- Physical camera behavior on mobile devices should be tested on HTTPS/localhost hardware.
- Automatic diagram recognition is **not** implemented yet (Phase 05).
