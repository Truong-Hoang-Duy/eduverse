import { describe, expect, it } from "vitest";

import {
  PROJECT_FEATURE_MAX,
  PROJECT_FEATURES_MAX,
  PROJECT_FEATURES_TOTAL_MAX,
  parseProjectFeatures,
  validateProjectFeatures,
} from "@/lib/project-limits";

describe("project-limits (features textarea)", () => {
  it("parses multi-line textarea input, strips bullet prefixes, and drops blank lines", () => {
    const raw = [
      "- Đăng nhập / Đăng ký phân quyền người dùng",
      "• Tìm kiếm sách theo tên, tác giả, thể loại",
      "   ",
      "* Mượn trả sách trực tuyến",
      "Thống kê sách được mượn nhiều nhất",
    ].join("\r\n");

    expect(parseProjectFeatures(raw)).toEqual([
      "Đăng nhập / Đăng ký phân quyền người dùng",
      "Tìm kiếm sách theo tên, tác giả, thể loại",
      "Mượn trả sách trực tuyến",
      "Thống kê sách được mượn nhiều nhất",
    ]);
  });

  it("allows long descriptive paragraphs well beyond the legacy 80-char limit", () => {
    const longParagraph =
      "Hệ thống quản lý thư viện cho phép học sinh và thủ thư đăng nhập theo phân quyền riêng biệt, tìm kiếm sách theo tên, tác giả, thể loại, năm xuất bản, theo dõi lịch sử mượn trả theo thời gian thực và gửi thông báo nhắc hạn tự động trước 3 ngày.".repeat(
        4
      );
    expect(longParagraph.length).toBeGreaterThan(500);

    const parsed = parseProjectFeatures(longParagraph);
    expect(parsed).toEqual([longParagraph]);
    expect(validateProjectFeatures(parsed)).toBeNull();
  });

  it("rejects more than PROJECT_FEATURES_MAX lines", () => {
    const tooMany = Array.from(
      { length: PROJECT_FEATURES_MAX + 1 },
      (_, i) => `Chức năng ${i + 1}`
    );
    expect(validateProjectFeatures(tooMany)).toContain(
      String(PROJECT_FEATURES_MAX)
    );
  });

  it("rejects a single feature longer than PROJECT_FEATURE_MAX", () => {
    const tooLong = ["a".repeat(PROJECT_FEATURE_MAX + 1)];
    expect(validateProjectFeatures(tooLong)).toContain(
      String(PROJECT_FEATURE_MAX)
    );
  });

  it("rejects combined features exceeding PROJECT_FEATURES_TOTAL_MAX", () => {
    const chunk = "x".repeat(2000);
    const overTotal = [chunk, chunk, "y".repeat(PROJECT_FEATURES_TOTAL_MAX - 3999)];
    expect(validateProjectFeatures(overTotal)).toContain(
      String(PROJECT_FEATURES_TOTAL_MAX)
    );
  });

  it("accepts empty features list", () => {
    expect(parseProjectFeatures("   \n\n  ")).toEqual([]);
    expect(validateProjectFeatures([])).toBeNull();
  });
});
