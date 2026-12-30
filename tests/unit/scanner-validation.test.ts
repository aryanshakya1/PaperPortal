import { describe, expect, it } from "vitest";
import {
  SCANNER_LIMITS,
  formatFileSize,
  validateImageFile,
  validateSourceDimensions,
} from "@/lib/scanner";

describe("Group A — Scanner file validation", () => {
  it("accepts valid JPEG, PNG, and WebP files", () => {
    expect(validateImageFile({ size: 2048, type: "image/jpeg", name: "a.jpg" }).success).toBe(true);
    expect(validateImageFile({ size: 2048, type: "image/png", name: "b.png" }).success).toBe(true);
    expect(validateImageFile({ size: 2048, type: "image/webp", name: "c.webp" }).success).toBe(true);
  });

  it("rejects missing, non-object, empty, and oversized files", () => {
    expect(validateImageFile(null).success).toBe(false);
    expect(validateImageFile("file.png").success).toBe(false);

    const empty = validateImageFile({ size: 0, type: "image/png", name: "empty.png" });
    expect(empty.success).toBe(false);
    if (!empty.success) expect(empty.error.code).toBe("empty-file");

    const huge = validateImageFile({
      size: SCANNER_LIMITS.maxFileSizeBytes + 1,
      type: "image/jpeg",
      name: "huge.jpg",
    });
    expect(huge.success).toBe(false);
    if (!huge.success) expect(huge.error.code).toBe("file-too-large");
  });

  it("rejects unsupported formats including SVG and gives guidance for HEIC", () => {
    const svg = validateImageFile({ size: 1024, type: "image/svg+xml", name: "x.svg" });
    expect(svg.success).toBe(false);
    if (!svg.success) expect(svg.error.code).toBe("svg-unsupported");

    const heic = validateImageFile({ size: 1024, type: "image/heic", name: "IMG_001.HEIC" });
    expect(heic.success).toBe(false);
    if (!heic.success) {
      expect(heic.error.code).toBe("heic-unsupported");
      expect(heic.error.message).toContain("JPEG");
    }

    const pdf = validateImageFile({ size: 1024, type: "application/pdf", name: "doc.pdf" });
    expect(pdf.success).toBe(false);
    if (!pdf.success) expect(pdf.error.code).toBe("unsupported-format");
  });

  it("formats file sizes cleanly", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe("2.50 MB");
  });
});

describe("Group B — Source dimension validation", () => {
  it("accepts valid dimensions and rejects zero, invalid, tiny, and >24MP images", () => {
    expect(validateSourceDimensions(1400, 1000).success).toBe(true);
    expect(validateSourceDimensions(0, 500).success).toBe(false);
    expect(validateSourceDimensions(500, 0).success).toBe(false);
    expect(validateSourceDimensions(NaN, 500).success).toBe(false);

    const small = validateSourceDimensions(150, 300);
    expect(small.success).toBe(false);
    if (!small.success) expect(small.error.code).toBe("too-small");

    const huge = validateSourceDimensions(6000, 5000); // 30 MP
    expect(huge.success).toBe(false);
    if (!huge.success) expect(huge.error.code).toBe("too-many-pixels");
  });
});
