import { describe, expect, it } from "vitest";

import {
  buildSessionsForNewClassFromLms,
  extractShortClassCodeFromLms,
  generateStudentUsername,
  isSameLmsClassCode,
} from "./lms-class-import";

describe("lms-class-import", () => {
  it("isSameLmsClassCode phân biệt đúng lớp giống nhau và khác nhau giữa CodeLuma và LMS", () => {
    expect(isSameLmsClassCode("ONL-CSA29", "ONL-CSA29")).toBe(true);
    expect(isSameLmsClassCode("CSA29", "ONL-CSA29")).toBe(true);
    expect(isSameLmsClassCode("PTB36", "BH-C4K-PTB36-ONL-HB")).toBe(true);
    expect(isSameLmsClassCode("ONL-CSA29", "CSA29")).toBe(true);

    // Hai lớp hoàn toàn khác nhau (ca thực tế user gặp)
    expect(isSameLmsClassCode("ONL-CSA29", "BH-C4K-PTB36-ONL-HB")).toBe(false);
    expect(isSameLmsClassCode("CSA29", "BH-C4K-PTB36-ONL-HB")).toBe(false);
    expect(isSameLmsClassCode("BH-CSA06", "ONL-CSA06")).toBe(false);
  });

  it("extractShortClassCodeFromLms rút đúng mã lớp chuẩn CodeLuma", () => {
    expect(
      extractShortClassCodeFromLms("ONL-CSA29", ["CSA", "CSB", "PTB"])
    ).toBe("CSA29");
    expect(
      extractShortClassCodeFromLms("BH-C4K-PTB36-ONL-HB", ["PTB", "CSA"])
    ).toBe("PTB36");
    expect(extractShortClassCodeFromLms("HN-JSB12", [])).toBe("JSB12");
    expect(extractShortClassCodeFromLms("BH-C4K-ONL-HB", [])).toBe("");
  });

  it("generateStudentUsername bỏ dấu đ/Đ đúng, chuẩn định dạng và không trùng", () => {
    const taken = new Set<string>(["an.nt"]);

    expect(generateStudentUsername("Đỗ Minh Khôi", taken)).toBe("khoi.dm");
    expect(generateStudentUsername("Đặng Mạnh Khôi", taken)).toBe("khoi.dm2");
    expect(generateStudentUsername("Nguyễn Thành An", taken)).toBe("an.nt2");
    expect(generateStudentUsername("An", taken)).toBe("an0");

    for (const u of taken) {
      expect(u).toMatch(/^[a-z0-9._]{3,20}$/);
    }
  });

  it("buildSessionsForNewClassFromLms ưu tiên giáo án lớp nguồn và điền ngày học từ LMS", () => {
    const rows = buildSessionsForNewClassFromLms({
      totalSessions: 3,
      curriculumSessions: [
        {
          session_number: 1,
          title: "Giới thiệu Python & biến",
          content: "- Kiến thức: Biến và kiểu dữ liệu",
          is_periodic_test: false,
          is_project_period: false,
          is_final_presentation: false,
        },
        {
          session_number: 2,
          title: "Buổi 2",
          content: null,
          is_periodic_test: false,
          is_project_period: true,
          is_final_presentation: false,
        },
      ],
      lmsSessions: [
        {
          sessionNumber: 1,
          title: "Slot 1 LMS",
          content: "LMS summary 1",
          sessionDate: "2026-12-07",
          sessionFormat: "standard",
          students: [],
        },
        {
          sessionNumber: 2,
          title: "Câu lệnh điều kiện",
          content: "Thực hành if-else",
          sessionDate: "2026-12-14",
          sessionFormat: "standard",
          students: [],
        },
        {
          sessionNumber: 3,
          title: "Kiểm tra giữa khóa",
          content: "Checkpoint",
          sessionDate: "2026-12-21",
          sessionFormat: "periodic_test",
          students: [],
        },
      ],
    });

    expect(rows).toEqual([
      {
        session_number: 1,
        title: "Giới thiệu Python & biến",
        content: "- Kiến thức: Biến và kiểu dữ liệu",
        session_date: "2026-12-07",
        is_periodic_test: false,
        is_project_period: false,
        is_final_presentation: false,
      },
      {
        session_number: 2,
        title: "Câu lệnh điều kiện",
        content: "Thực hành if-else",
        session_date: "2026-12-14",
        is_periodic_test: false,
        is_project_period: true,
        is_final_presentation: false,
      },
      {
        session_number: 3,
        title: "Kiểm tra giữa khóa",
        content: "Checkpoint",
        session_date: "2026-12-21",
        is_periodic_test: true,
        is_project_period: false,
        is_final_presentation: false,
      },
    ]);
  });
});
