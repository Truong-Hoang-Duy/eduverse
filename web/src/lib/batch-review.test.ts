import { describe, expect, it } from "vitest";

import {
  buildReviewSaveFormData,
  resolveBatchStudentInputs,
  shouldStopBatchOnError,
} from "./batch-review";
import { createDefaultFinalEvaluation } from "./presentation-evaluation";

describe("resolveBatchStudentInputs", () => {
  it("gộp quan sát SPCK từ DB và bản nháp localStorage, tách lại cực tính chuẩn", () => {
    const res = resolveBatchStudentInputs({
      saved: {
        strengths: ["Nghiêm túc, tập trung trong suốt buổi học"],
        improvements: [],
        ai_generated_comment: "Nhận xét cũ",
        is_absent: false,
        student_note: "Ghi chú cũ",
      },
      draft: {
        spckNotes: [
          "Nghiêm túc, tập trung trong suốt buổi học",
          "Cần hỗ trợ thêm để hoàn thiện sản phẩm",
        ],
        studentNote: "Đã hoàn thành slide Canva",
      },
      isProjectPeriod: true,
      hasFinalEvaluation: false,
    });

    expect(res.projectProgressNotes).toEqual([
      "Nghiêm túc, tập trung trong suốt buổi học",
      "Cần hỗ trợ thêm để hoàn thiện sản phẩm",
    ]);
    expect(res.saveStrengths).toEqual([
      "Nghiêm túc, tập trung trong suốt buổi học",
    ]);
    expect(res.saveImprovements).toEqual([
      "Cần hỗ trợ thêm để hoàn thiện sản phẩm",
    ]);
    expect(res.studentNote).toBe("Đã hoàn thành slide Canva");
  });

  it("gộp quan sát buổi kiểm tra / Buổi 14 và hợp nhất student_note cũ vào ô gradingSummary duy nhất", () => {
    const res = resolveBatchStudentInputs({
      saved: {
        strengths: ["Thuyết trình tự tin"],
        improvements: ["Cần nói chậm lại"],
        ai_generated_comment: null,
        is_absent: false,
        student_note: "Thỉnh thoảng hơi vấp",
        grading_summary: "Có website demo về định giá cho thẻ pokemon.",
      },
      draft: {
        observations: ["Thuyết trình tự tin", "Trả lời câu hỏi tốt"],
      },
      isProjectPeriod: false,
      hasFinalEvaluation: true,
    });

    expect(res.presentationNotes).toBe(
      "Thuyết trình tự tin. Cần nói chậm lại. Trả lời câu hỏi tốt"
    );
    expect(res.gradingSummary).toBe(
      "Có website demo về định giá cho thẻ pokemon.\nThỉnh thoảng hơi vấp"
    );
    expect(res.studentNote).toBe("");
    expect(res.saveStrengths).toContain("Thuyết trình tự tin");
    expect(res.saveImprovements).toContain("Cần nói chậm lại");
  });

  it("giữ nguyên điểm mạnh/cần cải thiện cho buổi học thường", () => {
    const res = resolveBatchStudentInputs({
      saved: {
        strengths: ["Hiểu bài nhanh"],
        improvements: ["Cần kiểm tra lỗi kỹ hơn"],
        ai_generated_comment: "Cũ",
        is_absent: false,
        student_note: null,
      },
      isProjectPeriod: false,
      hasFinalEvaluation: false,
    });

    expect(res.saveStrengths).toEqual(["Hiểu bài nhanh"]);
    expect(res.saveImprovements).toEqual(["Cần kiểm tra lỗi kỹ hơn"]);
    expect(res.projectProgressNotes).toEqual([]);
    expect(res.studentNote).toBe("");
  });
});

describe("buildReviewSaveFormData", () => {
  it("đóng gói đầy đủ FormData tương thích cả lớp cố định lẫn lớp dạy thay", () => {
    const fd = buildReviewSaveFormData({
      sessionId: "sess-1",
      studentId: "stu-1",
      strengths: ["Mạnh 1", "Mạnh 2"],
      improvements: ["Cải thiện 1"],
      studentNote: "Ghi chú riêng",
      gradingSummary: "Có website demo định giá thẻ pokemon",
      aiComment: "Sản phẩm: Dự đoán giá nhà\n\nNhững phần em đã thực hiện:\n- Làm sạch dữ liệu.",
      extraHiddenFields: { substitute_class_id: "sub-99" },
    });

    expect(fd.get("session_id")).toBe("sess-1");
    expect(fd.get("student_id")).toBe("stu-1");
    expect(fd.get("is_absent")).toBe("false");
    expect(fd.get("is_makeup_done")).toBe("false");
    expect(fd.get("student_note")).toBe("Ghi chú riêng");
    expect(fd.get("grading_summary")).toBe("Có website demo định giá thẻ pokemon");
    expect(fd.get("ai_comment")).toContain("Sản phẩm: Dự đoán giá nhà");
    expect(fd.getAll("strengths")).toEqual(["Mạnh 1", "Mạnh 2"]);
    expect(fd.getAll("improvements")).toEqual(["Cải thiện 1"]);
    expect(fd.get("substitute_class_id")).toBe("sub-99");
    // Không truyền bảng ĐNL → không gửi field, server giữ nguyên cột DB.
    expect(fd.has("final_evaluation")).toBe(false);
  });

  it("should serialize the generated final evaluation for saving to DB", () => {
    const evaluation = createDefaultFinalEvaluation("Nhận xét");
    const fd = buildReviewSaveFormData({
      sessionId: "sess-1",
      studentId: "stu-1",
      strengths: [],
      improvements: [],
      studentNote: "",
      aiComment: "Nhận xét",
      finalEvaluation: evaluation,
    });
    expect(JSON.parse(String(fd.get("final_evaluation")))).toEqual(evaluation);
  });
});

describe("shouldStopBatchOnError", () => {
  it("dừng sớm khi gặp lỗi quota, API key hoặc hết phiên đăng nhập", () => {
    expect(shouldStopBatchOnError("AI đang bận, thử lại sau ít phút")).toBe(true);
    expect(shouldStopBatchOnError("API key Gemini không hợp lệ")).toBe(true);
    expect(shouldStopBatchOnError("Phiên đăng nhập hết hạn.")).toBe(true);
    expect(shouldStopBatchOnError("OpenAI trả 429 hết hạn mức")).toBe(true);
  });

  it("không dừng hàng loạt với lỗi cục bộ đơn lẻ", () => {
    expect(shouldStopBatchOnError("Lỗi đọc dữ liệu tạm thời")).toBe(false);
    expect(shouldStopBatchOnError(undefined)).toBe(false);
  });
});
