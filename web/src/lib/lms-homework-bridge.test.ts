import { describe, expect, it } from "vitest";

import {
  buildLmsStudentLessonKey,
  buildLmsSubmissionKey,
  cleanSubmissionAttachmentName,
  formatGradeForLmsSubmission,
  LMS_REDO_REASON_HEADER,
  matchLmsHomeworkAssignment,
  parseLmsSubmissionTitle,
  syncLmsNoteForScoreThreshold,
  type LmsCatalogAssignment,
  type LmsCatalogCourse,
} from "./lms-homework-bridge";

describe("parseLmsSubmissionTitle", () => {
  it("should parse standard MindX LMS submission modal title", () => {
    expect(
      parseLmsSubmissionTitle("BH-CSI04-Lesson 1-Đinh Duy Khôi-Practice task 1")
    ).toEqual({
      classCode: "BH-CSI04",
      sessionNumber: 1,
      studentName: "Đinh Duy Khôi",
      taskTitle: "Practice task 1",
    });
  });

  it("should keep multi-segment LMS class codes intact before Lesson N", () => {
    expect(
      parseLmsSubmissionTitle(
        "BH-C4K-PTB36-ONL-HB-Lesson 10-Nguyễn Minh Khôi-Practice task 2"
      )
    ).toEqual({
      classCode: "BH-C4K-PTB36-ONL-HB",
      sessionNumber: 10,
      studentName: "Nguyễn Minh Khôi",
      taskTitle: "Practice task 2",
    });
  });

  it("should support Homework / Buổi labels and titles without task suffix", () => {
    expect(
      parseLmsSubmissionTitle("ONL-CSA29 - Homework 4 - Trần Văn An")
    ).toEqual({
      classCode: "ONL-CSA29",
      sessionNumber: 4,
      studentName: "Trần Văn An",
      taskTitle: "",
    });
  });
});

describe("cleanSubmissionAttachmentName", () => {
  it("should strip 13-digit LMS timestamp prefix while preserving extension", () => {
    expect(
      cleanSubmissionAttachmentName(
        "1796534463053-BAO_CAO_THUC_HANH_KHAM_PHA.ipynb"
      )
    ).toBe("BAO_CAO_THUC_HANH_KHAM_PHA.ipynb");
  });

  it("should extract filename from full URL with query params", () => {
    expect(
      cleanSubmissionAttachmentName(
        "https://cdn.mindx.edu.vn/uploads/1796534463053_bai_tap_1.zip?token=abc"
      )
    ).toBe("bai_tap_1.zip");
  });
});

describe("matchLmsHomeworkAssignment", () => {
  const courses: LmsCatalogCourse[] = [
    { id: "c-csb", code: "CSB", name: "Computer Science Basic" },
    { id: "c-csa", code: "CSA", name: "Computer Science Advance" },
    { id: "c-csi", code: "CSI", name: "Computer Science Intensive" },
    { id: "c-ptb", code: "PTB", name: "Python Basic" },
  ];

  const assignments: LmsCatalogAssignment[] = [
    {
      id: "a-csi-1",
      courseId: "c-csi",
      courseCode: "CSI",
      sessionNumber: 1,
      title: "Khám phá dữ liệu",
    },
    {
      id: "a-csi-2",
      courseId: "c-csi",
      courseCode: "CSI",
      sessionNumber: 2,
      title: "Trực quan hóa",
    },
    {
      id: "a-ptb-10",
      courseId: "c-ptb",
      courseCode: "PTB",
      sessionNumber: 10,
      title: "Hàm trong Python",
    },
  ];

  it("should match exact course and session assignment from BH-CSI04 Lesson 1", () => {
    expect(
      matchLmsHomeworkAssignment({
        classCode: "BH-CSI04",
        sessionNumber: 1,
        courses,
        assignments,
      })
    ).toEqual({
      courseId: "c-csi",
      assignmentId: "a-csi-1",
    });
  });

  it("should match multi-segment class code BH-C4K-PTB36-ONL-HB Lesson 10", () => {
    expect(
      matchLmsHomeworkAssignment({
        classCode: "BH-C4K-PTB36-ONL-HB",
        sessionNumber: 10,
        courses,
        assignments,
      })
    ).toEqual({
      courseId: "c-ptb",
      assignmentId: "a-ptb-10",
    });
  });

  it("should return matched courseId with empty assignmentId when session has no spec yet", () => {
    expect(
      matchLmsHomeworkAssignment({
        classCode: "BH-CSI04",
        sessionNumber: 7,
        courses,
        assignments,
      })
    ).toEqual({
      courseId: "c-csi",
      assignmentId: "",
    });
  });
});

describe("formatGradeForLmsSubmission", () => {
  it("should keep 0-100 score and format clean bullets without repeating score or title", () => {
    const res = formatGradeForLmsSubmission({
      score: 85,
      bullets: [
        "Đã hoàn thành đúng yêu cầu đọc dữ liệu CSV và thống kê cơ bản.",
        "- Biểu đồ trực quan, đặt tên biến rõ ràng.",
        "• Cần kiểm tra thêm giá trị thiếu (NaN) trước khi tính trung bình.",
      ],
      quiz: null,
    });

    expect(res.score).toBe(85);
    expect(res.requestRedo).toBe(false);
    expect(res.noteText).toBe(
      [
        "- Đã hoàn thành đúng yêu cầu đọc dữ liệu CSV và thống kê cơ bản.",
        "- Biểu đồ trực quan, đặt tên biến rõ ràng.",
        "- Cần kiểm tra thêm giá trị thiếu (NaN) trước khi tính trung bình.",
      ].join("\n")
    );
    expect(res.noteText).not.toContain("85");
    expect(res.noteText).not.toContain("Đề bài");
  });

  it("should switch to requestRedo mode with redo reason header when score is below 50", () => {
    const res = formatGradeForLmsSubmission({
      score: 25,
      bullets: [
        "File nộp lên chưa đúng nội dung bài tập thực hành của buổi học.",
        "Thiếu toàn bộ phần xử lý dữ liệu và huấn luyện mô hình theo yêu cầu đề bài.",
      ],
      quiz: null,
    });

    expect(res.score).toBe(25);
    expect(res.requestRedo).toBe(true);
    expect(res.noteText).toBe(
      [
        LMS_REDO_REASON_HEADER,
        "- File nộp lên chưa đúng nội dung bài tập thực hành của buổi học.",
        "- Thiếu toàn bộ phần xử lý dữ liệu và huấn luyện mô hình theo yêu cầu đề bài.",
      ].join("\n")
    );

    // Nếu GV chỉnh tay điểm lên >= 50 thì tự gỡ dòng mở đầu yêu cầu làm lại
    const upgraded = syncLmsNoteForScoreThreshold(res.noteText, 60);
    expect(upgraded).not.toContain(LMS_REDO_REASON_HEADER);
    expect(upgraded).toContain("- File nộp lên chưa đúng nội dung");
  });

  it("should clamp score to 0..100 and include quiz summary when quiz mode is active", () => {
    const res = formatGradeForLmsSubmission({
      score: null,
      bullets: [],
      quiz: {
        tong_so: 4,
        so_dung: 3,
        cau_hoi: [
          { cau: 1, dung: true, em_chon: "A", dap_an_dung: "A", giai_thich: "" },
          { cau: 2, dung: true, em_chon: "B", dap_an_dung: "B", giai_thich: "" },
          { cau: 3, dung: true, em_chon: "C", dap_an_dung: "C", giai_thich: "" },
          {
            cau: 4,
            dung: false,
            em_chon: "A",
            dap_an_dung: "D",
            giai_thich: "Hàm len() trả về số phần tử.",
          },
        ],
      },
    });

    expect(res.score).toBe(75);
    expect(res.noteText).toContain("- Trắc nghiệm: Đúng 3/4 câu.");
    expect(res.noteText).toContain(
      "- Câu 4: em chọn A, đáp án đúng là D (Hàm len() trả về số phần tử.)"
    );
  });
});

describe("buildLmsSubmissionKey & buildLmsStudentLessonKey", () => {
  it("should normalize full vs short class codes and Vietnamese diacritics consistently", () => {
    const k1 = buildLmsSubmissionKey({
      classCode: "BH-CSI04",
      sessionNumber: 1,
      studentName: "Đinh Duy Khôi",
      taskTitle: "Practice task 1",
      knownCourseCodes: ["CSI"],
    });
    const k2 = buildLmsSubmissionKey({
      classCode: "CSI04",
      sessionNumber: 1,
      studentName: "dinh  duy khoi",
      taskTitle: "practice task 1",
      knownCourseCodes: ["CSI"],
    });
    expect(k1).toBe(k2);

    const baseKey = buildLmsStudentLessonKey({
      classCode: "BH-CSI04",
      sessionNumber: 1,
      studentName: "Đinh Duy Khôi",
      knownCourseCodes: ["CSI"],
    });
    expect(k1.startsWith(baseKey)).toBe(true);
  });
});
