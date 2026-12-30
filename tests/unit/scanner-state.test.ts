import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_EDIT_STATE,
  INITIAL_SCANNER_STATE,
  scannerReducer,
  type PreparedSketch,
  type SourceImageMetadata,
} from "@/lib/scanner";
import { stopMediaStream } from "@/hooks/useCamera";

const dummyBlob = new Blob(["demo"], { type: "image/jpeg" });
const dummyMeta: SourceImageMetadata = {
  width: 1400,
  height: 1000,
  sizeBytes: 50000,
  mimeType: "image/jpeg",
  source: "upload",
  originalFileName: "diagram.jpg",
};
const dummyPrepared: PreparedSketch = {
  blob: dummyBlob,
  mimeType: "image/jpeg",
  width: 1400,
  height: 1000,
  sizeBytes: 42000,
  source: "upload",
  originalFileName: "diagram.jpg",
};

describe("Group E — Scanner state transitions", () => {
  it("handles idle -> decoding -> editing -> processing -> prepared -> reset lifecycle", () => {
    const decoding = scannerReducer(INITIAL_SCANNER_STATE, {
      type: "START_DECODE",
      operationId: 1,
    });
    expect(decoding.status).toBe("decoding");

    const editing = scannerReducer(decoding, {
      type: "DECODE_SUCCESS",
      operationId: 1,
      blob: dummyBlob,
      metadata: dummyMeta,
    });
    expect(editing.status).toBe("editing");

    const rotated = scannerReducer(editing, { type: "ROTATE_CW" });
    expect(rotated.edits.rotation).toBe(90);

    const enhanced = scannerReducer(rotated, { type: "TOGGLE_ENHANCE" });
    expect(enhanced.edits.enhanced).toBe(true);

    const restored = scannerReducer(enhanced, { type: "RESTORE_ORIGINAL" });
    expect(restored.edits).toEqual(DEFAULT_EDIT_STATE);

    const processing = scannerReducer(restored, {
      type: "START_PROCESS",
      operationId: 2,
    });
    expect(processing.status).toBe("processing");

    const prepared = scannerReducer(processing, {
      type: "PROCESS_SUCCESS",
      operationId: 2,
      prepared: dummyPrepared,
    });
    expect(prepared.status).toBe("prepared");
    expect(prepared.prepared).toEqual(dummyPrepared);

    const replaced = scannerReducer(prepared, { type: "REPLACE_IMAGE" });
    expect(replaced.status).toBe("idle");
    expect(replaced.sourceBlob).toBeNull();
    expect(replaced.prepared).toBeNull();
  });

  it("handles camera request, active, error, and recovery states", () => {
    const req = scannerReducer(INITIAL_SCANNER_STATE, {
      type: "REQUEST_CAMERA",
      operationId: 1,
    });
    expect(req.status).toBe("requesting-camera");

    const active = scannerReducer(req, { type: "CAMERA_READY", operationId: 1 });
    expect(active.status).toBe("camera-active");

    const errored = scannerReducer(req, {
      type: "CAMERA_ERROR",
      operationId: 1,
      message: "Permission denied",
    });
    expect(errored.status).toBe("error");
    expect(errored.errorMessage).toBe("Permission denied");

    const cleared = scannerReducer(errored, { type: "CLEAR_ERROR" });
    expect(cleared.status).toBe("idle");
    expect(cleared.errorMessage).toBeNull();
  });
});

describe("Group F — Stale operation rejection and camera cleanup", () => {
  it("ignores stale async decode and camera results", () => {
    const op1 = scannerReducer(INITIAL_SCANNER_STATE, {
      type: "START_DECODE",
      operationId: 1,
    });
    const op2 = scannerReducer(op1, {
      type: "START_DECODE",
      operationId: 2,
    });

    // Late resolution from op1 must NOT overwrite op2.
    const afterStale = scannerReducer(op2, {
      type: "DECODE_SUCCESS",
      operationId: 1,
      blob: dummyBlob,
      metadata: dummyMeta,
    });
    expect(afterStale.status).toBe("decoding");
    expect(afterStale.activeOperationId).toBe(2);
    expect(afterStale.sourceBlob).toBeNull();
  });

  it("stops every track when releasing a MediaStream", () => {
    const stopA = vi.fn();
    const stopB = vi.fn();
    const fakeStream = {
      getTracks: () => [{ stop: stopA }, { stop: stopB }],
    } as unknown as MediaStream;

    stopMediaStream(fakeStream);
    expect(stopA).toHaveBeenCalledTimes(1);
    expect(stopB).toHaveBeenCalledTimes(1);
  });
});
