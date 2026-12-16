import { describe, expect, it } from "vitest";
import {
  crestVersionUrl,
  detectCrestMimeType,
  MAX_CREST_BYTES,
  validateCrestUpload,
} from "./crests";

const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);
const webpBytes = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x00,
]);

describe("crest image helpers", () => {
  it("detects PNG, JPEG, and WebP signatures", () => {
    expect(detectCrestMimeType(pngBytes)).toBe("image/png");
    expect(detectCrestMimeType(jpegBytes)).toBe("image/jpeg");
    expect(detectCrestMimeType(webpBytes)).toBe("image/webp");
    expect(detectCrestMimeType(new Uint8Array([0x47, 0x49, 0x46, 0x38]))).toBeNull();
    expect(detectCrestMimeType(new Uint8Array())).toBeNull();
  });

  it("validates uploaded files by size and magic bytes", async () => {
    const missing = await validateCrestUpload(null);
    expect(missing).toEqual({ upload: null, error: null });

    const png = new File([pngBytes], "crest.png", { type: "image/png" });
    const valid = await validateCrestUpload(png);
    expect(valid.error).toBeNull();
    expect(valid.upload?.mimeType).toBe("image/png");

    const fakeImage = new File(["not an image"], "crest.png", { type: "image/png" });
    const invalid = await validateCrestUpload(fakeImage);
    expect(invalid.upload).toBeNull();
    expect(invalid.error).toBe("Crest must be a PNG, JPEG, or WebP image.");

    const tooLarge = new File([new Uint8Array(MAX_CREST_BYTES + 1)], "big.png", {
      type: "image/png",
    });
    const big = await validateCrestUpload(tooLarge);
    expect(big.error).toBe("Crest image must be 1 MB or smaller.");
  });

  it("builds a versioned crest URL only when a crest exists", () => {
    expect(crestVersionUrl(3, "2026-12-16T20:45:00.000Z")).toBe(
      "/crests/3?v=2026-12-16T20%3A45%3A00.000Z",
    );
    expect(crestVersionUrl(3, null)).toBeNull();
  });
});
