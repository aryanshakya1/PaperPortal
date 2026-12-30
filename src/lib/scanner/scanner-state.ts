import {
  DEFAULT_EDIT_STATE,
  FULL_CROP,
  type ImageEditState,
  type NormalizedCropRect,
  type PreparedSketch,
  type ScannerMode,
  type ScannerStatus,
  type SourceImageMetadata,
} from "./types";
import { rotateClockwise, rotateCounterClockwise } from "./crop";

export interface ScannerState {
  readonly mode: ScannerMode;
  readonly status: ScannerStatus;
  readonly activeOperationId: number;
  readonly sourceBlob: Blob | null;
  readonly sourceMeta: SourceImageMetadata | null;
  readonly edits: ImageEditState;
  readonly prepared: PreparedSketch | null;
  readonly errorMessage: string | null;
}

export const INITIAL_SCANNER_STATE: ScannerState = {
  mode: "upload",
  status: "idle",
  activeOperationId: 0,
  sourceBlob: null,
  sourceMeta: null,
  edits: DEFAULT_EDIT_STATE,
  prepared: null,
  errorMessage: null,
};

export type ScannerAction =
  | { readonly type: "SET_MODE"; readonly mode: ScannerMode }
  | { readonly type: "REQUEST_CAMERA"; readonly operationId: number }
  | { readonly type: "CAMERA_READY"; readonly operationId: number }
  | { readonly type: "CAMERA_ERROR"; readonly operationId: number; readonly message: string }
  | { readonly type: "START_DECODE"; readonly operationId: number }
  | {
      readonly type: "DECODE_SUCCESS";
      readonly operationId: number;
      readonly blob: Blob;
      readonly metadata: SourceImageMetadata;
    }
  | { readonly type: "DECODE_ERROR"; readonly operationId: number; readonly message: string }
  | { readonly type: "ROTATE_CW" }
  | { readonly type: "ROTATE_CCW" }
  | { readonly type: "SET_CROP"; readonly crop: NormalizedCropRect }
  | { readonly type: "TOGGLE_ENHANCE" }
  | { readonly type: "TOGGLE_GRAYSCALE" }
  | { readonly type: "RESTORE_ORIGINAL" }
  | { readonly type: "START_PROCESS"; readonly operationId: number }
  | {
      readonly type: "PROCESS_SUCCESS";
      readonly operationId: number;
      readonly prepared: PreparedSketch;
    }
  | { readonly type: "PROCESS_ERROR"; readonly operationId: number; readonly message: string }
  | { readonly type: "EDIT_PREPARED" }
  | { readonly type: "REPLACE_IMAGE" }
  | { readonly type: "RETAKE_CAMERA"; readonly operationId: number }
  | { readonly type: "CLEAR_ERROR" }
  | { readonly type: "RESET" };

export function scannerReducer(state: ScannerState, action: ScannerAction): ScannerState {
  switch (action.type) {
    case "SET_MODE": {
      if (state.mode === action.mode && state.status !== "error") return state;
      return {
        ...state,
        mode: action.mode,
        status: "idle",
        errorMessage: null,
      };
    }

    case "REQUEST_CAMERA": {
      return {
        ...state,
        mode: "camera",
        status: "requesting-camera",
        activeOperationId: action.operationId,
        errorMessage: null,
      };
    }

    case "CAMERA_READY": {
      if (action.operationId !== state.activeOperationId) return state;
      return {
        ...state,
        status: "camera-active",
        errorMessage: null,
      };
    }

    case "CAMERA_ERROR": {
      if (action.operationId !== state.activeOperationId) return state;
      return {
        ...state,
        status: "error",
        errorMessage: action.message,
      };
    }

    case "START_DECODE": {
      return {
        ...state,
        status: "decoding",
        activeOperationId: action.operationId,
        errorMessage: null,
      };
    }

    case "DECODE_SUCCESS": {
      if (action.operationId !== state.activeOperationId) return state;
      return {
        ...state,
        status: "editing",
        sourceBlob: action.blob,
        sourceMeta: action.metadata,
        edits: DEFAULT_EDIT_STATE,
        prepared: null,
        errorMessage: null,
      };
    }

    case "DECODE_ERROR": {
      if (action.operationId !== state.activeOperationId) return state;
      return {
        ...state,
        status: "error",
        errorMessage: action.message,
      };
    }

    case "ROTATE_CW": {
      if (state.status !== "editing") return state;
      return {
        ...state,
        edits: {
          ...state.edits,
          rotation: rotateClockwise(state.edits.rotation),
          crop: FULL_CROP,
        },
      };
    }

    case "ROTATE_CCW": {
      if (state.status !== "editing") return state;
      return {
        ...state,
        edits: {
          ...state.edits,
          rotation: rotateCounterClockwise(state.edits.rotation),
          crop: FULL_CROP,
        },
      };
    }

    case "SET_CROP": {
      if (state.status !== "editing") return state;
      return {
        ...state,
        edits: {
          ...state.edits,
          crop: action.crop,
        },
      };
    }

    case "TOGGLE_ENHANCE": {
      if (state.status !== "editing") return state;
      return {
        ...state,
        edits: {
          ...state.edits,
          enhanced: !state.edits.enhanced,
        },
      };
    }

    case "TOGGLE_GRAYSCALE": {
      if (state.status !== "editing") return state;
      return {
        ...state,
        edits: {
          ...state.edits,
          grayscale: !state.edits.grayscale,
        },
      };
    }

    case "RESTORE_ORIGINAL": {
      if (state.status !== "editing") return state;
      return {
        ...state,
        edits: DEFAULT_EDIT_STATE,
      };
    }

    case "START_PROCESS": {
      if (!state.sourceBlob || !state.sourceMeta) return state;
      return {
        ...state,
        status: "processing",
        activeOperationId: action.operationId,
        errorMessage: null,
      };
    }

    case "PROCESS_SUCCESS": {
      if (action.operationId !== state.activeOperationId) return state;
      return {
        ...state,
        status: "prepared",
        prepared: action.prepared,
        errorMessage: null,
      };
    }

    case "PROCESS_ERROR": {
      if (action.operationId !== state.activeOperationId) return state;
      return {
        ...state,
        status: "editing",
        errorMessage: action.message,
      };
    }

    case "EDIT_PREPARED": {
      if (!state.sourceBlob || !state.sourceMeta) return state;
      return {
        ...state,
        status: "editing",
        prepared: null,
        errorMessage: null,
      };
    }

    case "REPLACE_IMAGE": {
      return {
        ...INITIAL_SCANNER_STATE,
        mode: "upload",
        activeOperationId: state.activeOperationId + 1,
      };
    }

    case "RETAKE_CAMERA": {
      return {
        ...INITIAL_SCANNER_STATE,
        mode: "camera",
        status: "requesting-camera",
        activeOperationId: action.operationId,
      };
    }

    case "CLEAR_ERROR": {
      return {
        ...state,
        status: state.sourceBlob ? "editing" : "idle",
        errorMessage: null,
      };
    }

    case "RESET": {
      return {
        ...INITIAL_SCANNER_STATE,
        activeOperationId: state.activeOperationId + 1,
      };
    }
  }
}
