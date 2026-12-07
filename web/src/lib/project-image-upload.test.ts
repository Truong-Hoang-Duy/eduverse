import { describe, expect, it } from "vitest";

import {
  PROJECT_IMAGE_MAX_BYTES,
  extractImgbbDirectUrl,
  hasValidImageMagicBytes,
  sanitizeUploadImageName,
  validateProjectImageFile,
} from "./project-image-upload";

describe("validateProjectImageFile", () => {
  it("should accept PNG, JPEG, and WebP within size limit", () => {
    expect(
      validateProjectImageFile({
        name: "home.png",
        type: "image/png",
        size: 120_000,
      })
    ).toBeNull();
    expect(
      validateProjectImageFile({
        name: "screen.jpg",
        type: "image/jpeg",
        size: 500_000,
      })
    ).toBeNull();
    expect(
      validateProjectImageFile({
        name: "preview.webp",
        type: "image/webp",
        size: 200_000,
      })
    ).toBeNull();
  });

  it("should reject empty files and files exceeding 8MB", () => {
    expect(
      validateProjectImageFile({ name: "a.png", type: "image/png", size: 0 })
    ).toContain("trống");
    expect(
      validateProjectImageFile({
        name: "huge.png",
        type: "image/png",
        size: PROJECT_IMAGE_MAX_BYTES + 1,
      })
    ).toContain("8 MB");
  });

  it("should reject SVG and non-image files", () => {
    expect(
      validateProjectImageFile({
        name: "icon.svg",
        type: "image/svg+xml",
        size: 1024,
      })
    ).toContain("SVG");
    expect(
      validateProjectImageFile({
        name: "doc.pdf",
        type: "application/pdf",
        size: 1024,
      })
    ).toContain("PNG, JPG");
  });
});

describe("hasValidImageMagicBytes", () => {
  it("should recognize PNG, JPEG, GIF, WEBP, and BMP signatures", () => {
    expect(
      hasValidImageMagicBytes(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
      )
    ).toBe(true);
    expect(
      hasValidImageMagicBytes(
        new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])
      )
    ).toBe(true);
    expect(
      hasValidImageMagicBytes(
        new Uint8Array([
          0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
        ])
      )
    ).toBe(true);
  });

  it("should reject plain text or encrypted bytes disguised as an image", () => {
    const fake = new TextEncoder().encode("<html>not an image file</html>");
    expect(hasValidImageMagicBytes(fake)).toBe(false);
    expect(hasValidImageMagicBytes(new Uint8Array([1, 2, 3]))).toBe(false);
  });
});

describe("sanitizeUploadImageName", () => {
  it("should strip accents and extensions for clean ImgBB slugs", () => {
    expect(sanitizeUploadImageName("Trang chủ thư viện 1.png")).toBe(
      "Trang-chu-thu-vien-1"
    );
    expect(sanitizeUploadImageName("Đồ án cuối khóa.JPG")).toBe(
      "Do-an-cuoi-khoa"
    );
    expect(sanitizeUploadImageName("...png")).toBe("san-pham");
  });
});

describe("extractImgbbDirectUrl", () => {
  it("should return direct url when ImgBB succeeds", () => {
    expect(
      extractImgbbDirectUrl({
        success: true,
        data: {
          url: "https://i.ibb.co/abc123/trang-chu.png",
          display_url: "https://i.ibb.co/abc123/trang-chu-display.png",
        },
      })
    ).toEqual({ url: "https://i.ibb.co/abc123/trang-chu.png" });
  });

  it("should fall back to display_url when url is missing", () => {
    expect(
      extractImgbbDirectUrl({
        success: true,
        data: { display_url: "https://i.ibb.co/abc123/screen.jpg" },
      })
    ).toEqual({ url: "https://i.ibb.co/abc123/screen.jpg" });
  });

  it("should return clear error on failure or unsafe url", () => {
    expect(
      extractImgbbDirectUrl({
        success: false,
        error: { message: "Invalid API v1 key." },
      }).error
    ).toContain("Invalid API v1 key.");

    expect(
      extractImgbbDirectUrl({
        success: true,
        data: { url: "javascript:alert(1)" },
      }).error
    ).toContain("không hợp lệ");
  });
});
