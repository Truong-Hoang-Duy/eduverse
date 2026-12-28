import { describe, expect, it } from "vitest";

import {
  buildAttachmentPath,
  CREATE_FORM_MAX_BYTES,
  describeAttachmentUploadError,
  formatBytes,
  isAttachmentPathOfCourse,
  sanitizeFileName,
  SPEC_MAX_BYTES,
  totalSizeFromHeaders,
  trimToWholeLines,
} from "./spec-storage";

/** Tên file đi thẳng vào Storage key nên phải sạch trước khi ghép đường dẫn. */
describe("sanitizeFileName", () => {
  it("should strip Vietnamese diacritics", () => {
    expect(sanitizeFileName("đề bài buổi 1.txt")).toBe("de_bai_buoi_1.txt");
    expect(sanitizeFileName("Bài Tập Số 3.pdf")).toBe("Bai_Tap_So_3.pdf");
  });

  it("should keep dots, dashes and underscores", () => {
    expect(sanitizeFileName("de-bai_buoi.1.txt")).toBe("de-bai_buoi.1.txt");
  });

  it("should neutralise path separators so no key escapes its folder", () => {
    // Tên do người dùng đặt; `/` và `\` phải biến mất, không được tạo thư mục lạ.
    expect(sanitizeFileName("../../etc/passwd")).not.toContain("/");
    expect(sanitizeFileName("..\..\win.ini")).not.toContain("\\");
    expect(sanitizeFileName("a/b/c.txt")).toBe("a_b_c.txt");
  });

  it("should replace spaces and odd characters", () => {
    expect(sanitizeFileName("bài (bản cuối) #2.txt")).toBe("bai__ban_cuoi___2.txt");
  });

  it("should leave an already-safe name untouched", () => {
    expect(sanitizeFileName("de-bai-1.txt")).toBe("de-bai-1.txt");
  });
});

describe("SPEC_MAX_BYTES", () => {
  it("should leave room under the Server Action body limit", () => {
    // File đề đi qua FormData (nhị phân) chứ KHÔNG base64 — base64 chỉ ở đường
    // CHẤM BÀI (`GRADING_BUDGET`). Nên ở đây chỉ cần chừa chỗ cho các field khác
    // của form dưới trần `bodySizeLimit: "10mb"` trong next.config.ts.
    const bodyLimit = 10 * 1024 * 1024;
    expect(SPEC_MAX_BYTES).toBeLessThan(bodyLimit);
    expect(bodyLimit - SPEC_MAX_BYTES).toBeGreaterThanOrEqual(1024 * 1024);
  });
});

describe("buildAttachmentPath", () => {
  const course = "11111111-2222-3333-4444-555555555555";

  it("should build a path the attachment checker accepts", () => {
    const path = buildAttachmentPath(course, "train_data.csv", 0, 1700000000000);
    expect(path).toBe(`${course}/1700000000000-att-train_data.csv`);
    expect(isAttachmentPathOfCourse(path, course)).toBe(true);
  });

  it("should give files of the same batch distinct paths", () => {
    const a = buildAttachmentPath(course, "data.csv", 0, 1700000000000);
    const b = buildAttachmentPath(course, "data.csv", 1, 1700000000000);
    expect(a).not.toBe(b);
  });

  it("should reject paths of another course or outside the attachment format", () => {
    const other = "99999999-2222-3333-4444-555555555555";
    expect(isAttachmentPathOfCourse(`${other}/1700000000000-att-a.csv`, course)).toBe(false);
    expect(isAttachmentPathOfCourse(`${course}/1700000000000-spec.pdf`, course)).toBe(false);
    expect(isAttachmentPathOfCourse(`${course}/x/1700000000000-att-a.csv`, course)).toBe(false);
    expect(isAttachmentPathOfCourse(`${course}/1700000000000-att-../a.csv`, course)).toBe(false);
  });
});

describe("CREATE_FORM_MAX_BYTES", () => {
  it("should stay under the 4.5MB request body cap of Vercel functions", () => {
    expect(CREATE_FORM_MAX_BYTES).toBeLessThan(4.5 * 1024 * 1024);
  });
});

describe("totalSizeFromHeaders", () => {
  it("should read the real size from Content-Range of a partial response", () => {
    expect(totalSizeFromHeaders("bytes 0-524287/104857600", "524288")).toBe(104857600);
  });

  it("should fall back to Content-Length when the server sent the whole file", () => {
    expect(totalSizeFromHeaders(null, "27000")).toBe(27000);
    expect(totalSizeFromHeaders(null, null)).toBeNull();
  });
});

describe("trimToWholeLines", () => {
  it("should drop the half-read last row of a cut CSV", () => {
    expect(trimToWholeLines("a,b\n1,2\n3,")).toBe("a,b\n1,2");
  });

  it("should keep text without any newline", () => {
    expect(trimToWholeLines("abc")).toBe("abc");
  });
});

describe("describeAttachmentUploadError", () => {
  it("should turn a Storage size error into a zip hint", () => {
    expect(
      describeAttachmentUploadError("train.csv", "The object exceeded the maximum allowed size")
    ).toContain(".zip");
    expect(
      describeAttachmentUploadError("train.csv", "Payload too large")
    ).toContain("Supabase Dashboard");
  });

  it("should keep unknown errors readable", () => {
    expect(describeAttachmentUploadError("a.csv", "boom")).toContain("boom");
  });
});

describe("formatBytes", () => {
  it("should format KB and MB", () => {
    expect(formatBytes(27 * 1024)).toBe("27 KB");
    expect(formatBytes(100 * 1024 * 1024)).toBe("100.0 MB");
  });
});
