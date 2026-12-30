export {
  ACCEPT_ATTRIBUTE,
  SCANNER_LIMITS,
  SUPPORTED_IMAGE_MIME_TYPES,
} from "./constants";

export type {
  Dimensions,
  ImageEditState,
  NormalizedCropRect,
  PixelRect,
  PreparedSketch,
  RotationDegrees,
  ScanSource,
  ScannerMode,
  ScannerStatus,
  ScannerValidationError,
  ScannerValidationResult,
  SourceImageMetadata,
  SupportedImageMimeType,
} from "./types";

export { DEFAULT_EDIT_STATE, FULL_CROP } from "./types";

export {
  formatFileSize,
  validateImageFile,
  validateSourceDimensions,
} from "./validation";

export {
  applyRotationToDimensions,
  calculateOutputDimensions,
  clampNormalizedCrop,
  computeContainedRect,
  normalizeRotation,
  normalizedCropToPixels,
  rotateClockwise,
  rotateCounterClockwise,
  screenRectToNormalizedCrop,
} from "./crop";

export {
  INITIAL_SCANNER_STATE,
  scannerReducer,
  type ScannerAction,
  type ScannerState,
} from "./scanner-state";
