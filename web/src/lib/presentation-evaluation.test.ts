import { describe, expect, it } from "vitest";

import {
  calculateDemoTotal,
  calculateGrandTotal,
  createDefaultFinalEvaluation,
  distributeScores,
  DNL_CRITERIA,
  FINAL_EXAM_OBSERVATION_GROUPS,
  type FinalPresentationEvaluation,
  formatFullEvaluationText,
  isImprovementObservation,
  PRESENTATION_OBSERVATION_GROUPS,
  restoreInitialObservations,
  scoreToLevel,
  splitObservationsByPolarity,
} from "./presentation-evaluation";


describe("presentation-evaluation", () => {
  it("should have all 9 DNL criteria across 3 groups", () => {
    expect(DNL_CRITERIA).toHaveLength(9);
    const groups = new Set(DNL_CRITERIA.map((c) => c.group));
    expect(groups).toEqual(new Set(["KIẾN THỨC", "KỸ NĂNG", "THÁI ĐỘ"]));

    const kienThuc = DNL_CRITERIA.filter((c) => c.group === "KIẾN THỨC");
    expect(kienThuc).toHaveLength(2);

    const kyNang = DNL_CRITERIA.filter((c) => c.group === "KỸ NĂNG");
    expect(kyNang).toHaveLength(5);

    const thaiDo = DNL_CRITERIA.filter((c) => c.group === "THÁI ĐỘ");
    expect(thaiDo).toHaveLength(2);
  });

  it("should correctly calculate demo total score", () => {
    const total = calculateDemoTotal({
      computational_thinking: 1.8,
      creative_thinking: 0.4,
      communication: 0.9,
      problem_solving: 0.9,
      computer_skills: 0.5,
    });
    expect(total).toBe(4.5);
  });

  it("should map scores to correct levels", () => {
    expect(scoreToLevel(5)).toBe("Giỏi");
    expect(scoreToLevel(4)).toBe("Khá");
    expect(scoreToLevel(3)).toBe("Khá");
    expect(scoreToLevel(2)).toBe("TB");
    expect(scoreToLevel(1)).toBe("TB");
  });

  it("should calculate grand total of knowledge and demo", () => {
    expect(calculateGrandTotal(3.5, 4.0)).toBe(7.5);
    expect(calculateGrandTotal(5.0, 5.0)).toBe(10.0);
  });

  it("should auto distribute scores and ensure total is not below 6.0", () => {
    // Thử với điểm dưới 6.0 -> tự động kẹp về tối thiểu 6.0
    const belowSix = distributeScores(4.0);
    expect(belowSix.total).toBe(6.0);
    expect(belowSix.knowledge_score).toBe(3.0);
    expect(belowSix.demo_total).toBe(3.0);
    expect(belowSix.computational_thinking).toBe(1.2);
    expect(belowSix.creative_thinking).toBe(0.3);
    expect(belowSix.communication).toBe(0.6);
    expect(belowSix.problem_solving).toBe(0.6);
    expect(belowSix.computer_skills).toBe(0.3);

    // Thử với điểm 7.0
    const seven = distributeScores(7.0);
    expect(seven.total).toBe(7.0);
    expect(seven.knowledge_score).toBe(3.5);
    expect(seven.demo_total).toBe(3.5);
    expect(seven.total).toBeGreaterThanOrEqual(6.0);

    // Thử với điểm 8.0
    const eight = distributeScores(8.0);
    expect(eight.total).toBe(8.0);
    expect(eight.knowledge_score).toBe(4.0);
    expect(eight.demo_total).toBe(4.0);
  });

  it("should format clean evaluation text for clipboard with total score", () => {
    const mockData: FinalPresentationEvaluation = {
      comment: "Em đã hoàn thành rất tốt khóa học.",
      demo_score: {
        knowledge_score: 4.0,
        computational_thinking: 1.8,
        creative_thinking: 0.4,
        communication: 0.9,
        problem_solving: 0.9,
        computer_skills: 0.5,
        demo_total: 4.5,
        total: 8.5,
      },
      dnl_evaluations: {
        kien_thuc_tu_hoc: {
          score: 4,
          level: "Khá",
          comment: "Chủ động tìm hiểu thêm.",
        },
      },
    };

    const text = formatFullEvaluationText("Nguyễn Văn A", mockData);
    expect(text).toContain("NGUYỄN VĂN A");
    expect(text).toContain("ĐIỂM TỔNG KẾT: 8.5/10.0");
    // Knowledge score is CodeLuma-only; the LMS area name labels the demo part.
    expect(text).toContain("Điểm kiến thức: 4/5.0 điểm");
    expect(text).toContain("Điểm demo sản phẩm (Demo2024 | CSI): 4.5/5.0 điểm");
    expect(text).toContain("Kiến thức học viên tự học: 4/5 (Khá)");
    expect(text).toContain('"Chủ động tìm hiểu thêm."');
  });

  it("should format evaluation text without demo score when hideDemoScore is true", () => {
    const mockData: FinalPresentationEvaluation = {
      comment: "Em hoàn thành xuất sắc bài kiểm tra cuối khóa.",
      demo_score: {
        knowledge_score: 4.0,
        computational_thinking: 1.8,
        creative_thinking: 0.4,
        communication: 0.9,
        problem_solving: 0.9,
        computer_skills: 0.5,
        demo_total: 4.5,
        total: 8.5,
      },
      dnl_evaluations: {
        kien_thuc_tu_hoc: {
          score: 4,
          level: "Khá",
          comment: "Làm bài kiểm tra nghiêm túc, hiểu rõ bản chất.",
        },
      },
    };

    const text = formatFullEvaluationText("Trần Thị B", mockData, {
      hideDemoScore: true,
    });
    expect(text).toContain("TRẦN THỊ B");
    expect(text).toContain("Em hoàn thành xuất sắc bài kiểm tra cuối khóa.");
    expect(text).not.toContain("ĐIỂM TỔNG KẾT");
    expect(text).not.toContain("Demo2024");
    expect(text).not.toContain("Điểm demo sản phẩm");
  });

  it("should format evaluation text with periodic exam header when isPeriodicExam is true", () => {
    const mockData: FinalPresentationEvaluation = {
      comment: "Em làm bài kiểm tra định kỳ tốt.",
      demo_score: {
        knowledge_score: 4.0,
        computational_thinking: 1.8,
        creative_thinking: 0.4,
        communication: 0.9,
        problem_solving: 0.9,
        computer_skills: 0.5,
        demo_total: 4.5,
        total: 8.5,
      },
      dnl_evaluations: {
        kien_thuc_tu_hoc: {
          score: 4,
          level: "Khá",
          comment: "Nắm chắc kiến thức đã học.",
        },
      },
    };

    const text = formatFullEvaluationText("Lê Văn C", mockData, {
      hideDemoScore: true,
      isPeriodicExam: true,
    });
    expect(text).toContain("LÊ VĂN C");
    expect(text).toContain("BẢNG ĐÁNH GIÁ NĂNG LỰC (KIỂM TRA ĐỊNH KỲ)");
    expect(text).toContain("[NHẬN XÉT BÀI KIỂM TRA ĐỊNH KỲ GỬI PHỤ HUYNH]");
    expect(text).toContain("Em làm bài kiểm tra định kỳ tốt.");
    expect(text).not.toContain("TỔNG KẾT KHÓA HỌC");
    expect(text).not.toContain("ĐIỂM TỔNG KẾT");
  });


  it("should create default final evaluation with 9 DNL criteria", () => {
    const defaultEval = createDefaultFinalEvaluation("Nhận xét mặc định");
    expect(defaultEval.comment).toBe("Nhận xét mặc định");
    expect(defaultEval.demo_score.total).toBe(7.0);
    expect(Object.keys(defaultEval.dnl_evaluations)).toHaveLength(9);
    for (const c of DNL_CRITERIA) {
      expect(defaultEval.dnl_evaluations[c.key]).toBeDefined();
      expect(defaultEval.dnl_evaluations[c.key].score).toBe(4);
      expect(defaultEval.dnl_evaluations[c.key].level).toBe("Khá");
    }
  });

  it("should have comprehensive presentation and exam observation groups", () => {
    expect(PRESENTATION_OBSERVATION_GROUPS.length).toBeGreaterThanOrEqual(3);
    for (const grp of PRESENTATION_OBSERVATION_GROUPS) {
      expect(grp.group).toBeTruthy();
      expect(grp.icon).toBeTruthy();
      expect(grp.items.length).toBeGreaterThanOrEqual(20);
      for (const item of grp.items) {
        expect(item.toLowerCase()).not.toContain("xuất sắc");
        expect(item.toLowerCase()).not.toContain("tuyệt vời");
        expect(item.toLowerCase()).not.toContain("hoàn hảo");
      }
    }

    expect(FINAL_EXAM_OBSERVATION_GROUPS.length).toBeGreaterThanOrEqual(2);
    for (const grp of FINAL_EXAM_OBSERVATION_GROUPS) {
      expect(grp.group).toBeTruthy();
      expect(grp.icon).toBeTruthy();
      expect(grp.items.length).toBeGreaterThanOrEqual(32);
      expect(grp.sections).toBeDefined();
      expect(grp.sections?.length).toBe(4);
      const levels = grp.sections?.map((s) => s.level);
      expect(levels).toEqual(["Giỏi", "Khá", "Trung bình", "Cần cố gắng"]);
      for (const sec of grp.sections ?? []) {
        expect(sec.items.length).toBeGreaterThanOrEqual(8);
      }
      // Không dùng các từ quá đà như "xuất sắc", "hiểu hết"
      for (const item of grp.items) {
        expect(item.toLowerCase()).not.toContain("xuất sắc");
        expect(item.toLowerCase()).not.toContain("hiểu hết");
      }
    }
  });

  it("should have correct display order for KIẾN THỨC criteria (tại lớp before tự học)", () => {
    const knowledgeCriteria = DNL_CRITERIA.filter((c) => c.group === "KIẾN THỨC");
    expect(knowledgeCriteria).toHaveLength(2);
    expect(knowledgeCriteria[0].key).toBe("kien_thuc_tai_lop");
    expect(knowledgeCriteria[0].name).toBe("[ĐNL] Kiến thức học viên đã được học tại lớp");
    expect(knowledgeCriteria[1].key).toBe("kien_thuc_tu_hoc");
    expect(knowledgeCriteria[1].name).toBe("[ĐNL] Kiến thức học viên tự học");
  });

  it("should have correct display order for THÁI ĐỘ criteria (về nhà before tại lớp)", () => {
    const attitudeCriteria = DNL_CRITERIA.filter((c) => c.group === "THÁI ĐỘ");
    expect(attitudeCriteria).toHaveLength(2);
    expect(attitudeCriteria[0].key).toBe("thai_do_ve_nha");
    expect(attitudeCriteria[0].name).toBe("[ĐNL] Thái độ luyện tập về nhà");
    expect(attitudeCriteria[1].key).toBe("thai_do_tai_lop");
    expect(attitudeCriteria[1].name).toBe("[ĐNL] Thái độ học tập trên lớp");
  });

  it("should classify observation items into strengths and improvements correctly", () => {
    expect(isImprovementObservation("Cần chú ý đọc kỹ yêu cầu đề thi")).toBe(true);
    expect(isImprovementObservation("Đôi lúc còn nôn nóng nộp bài sớm")).toBe(true);
    expect(isImprovementObservation("Chưa có thói quen tự kiểm tra lại bài")).toBe(true);
    expect(isImprovementObservation("Còn bị động khi gặp lỗi phát sinh")).toBe(true);
    expect(isImprovementObservation("Làm bài tập trung cao độ, thái độ rất nghiêm túc")).toBe(false);
    expect(isImprovementObservation("Nắm chắc kiến thức trọng tâm")).toBe(false);
    expect(isImprovementObservation("Căng thẳng, hồi hộp khi làm bài")).toBe(true);
    expect(isImprovementObservation("Tốc độ làm bài còn chậm")).toBe(true);
    expect(isImprovementObservation("Đọc lướt đề nên bỏ sót một vài yêu cầu nhỏ trong bài")).toBe(true);
    expect(isImprovementObservation("Quên lưu bài hoặc nộp nhầm/thiếu tệp đính kèm, cần nhắc kiểm tra lại")).toBe(true);
    expect(isImprovementObservation("Đã nhớ cú pháp cơ bản nhưng vận dụng vào bài thực hành chưa linh hoạt")).toBe(true);
    expect(isImprovementObservation("Biết áp dụng kiến thức cũ")).toBe(false);
    expect(isImprovementObservation("Kiên trì xử lý bài khó, không bỏ cuộc giữa chừng")).toBe(false);

    // Kiểm tra mọi level trong cả 2 nhóm đều có ít nhất 2 mục cải thiện và ít nhất 2 mục ưu điểm
    for (const grp of FINAL_EXAM_OBSERVATION_GROUPS) {
      for (const sec of grp.sections ?? []) {
        const improvements = sec.items.filter(isImprovementObservation);
        const strengths = sec.items.filter((item) => !isImprovementObservation(item));
        expect(improvements.length).toBeGreaterThanOrEqual(2);
        expect(strengths.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("should format MindX letter sections when present", () => {
    const defaultEval = createDefaultFinalEvaluation("Em học rất tốt");
    expect(defaultEval.mindx_letter).toBeDefined();
    expect(defaultEval.mindx_letter?.learned_from_mindx).toBe("");

    const evalWithLetter: FinalPresentationEvaluation = {
      ...defaultEval,
      mindx_letter: {
        learned_from_mindx: "Nắm vững lập trình Python hướng đối tượng",
        suggestions_from_mindx: "Bố mẹ tiếp tục nhắc em rèn tính cẩn thận khi nộp bài",
        future_direction: "Định hướng lên Computer Science Intensive (CSI)",
      },
    };

    const text = formatFullEvaluationText("Đinh Duy Khôi", evalWithLetter);
    expect(text).toContain("=== THƯ TỪ MINDX (GỬI PHỤ HUYNH) ===");
    expect(text).toContain("Nắm vững lập trình Python hướng đối tượng");
    expect(text).toContain("Bố mẹ tiếp tục nhắc em rèn tính cẩn thận khi nộp bài");
    expect(text).toContain("Định hướng lên Computer Science Intensive (CSI)");
  });

  it("should split observations into strengths and improvements without duplicates", () => {
    const result = splitObservationsByPolarity([
      "Làm bài tập trung cao độ, thái độ rất nghiêm túc",
      "Cần chú ý đọc kỹ yêu cầu đề thi, tránh làm vội bỏ sót câu nhỏ",
      "Nắm chắc kiến thức trọng tâm và cú pháp các câu lệnh",
      "Làm bài tập trung cao độ, thái độ rất nghiêm túc",
      "Đôi lúc còn nôn nóng nộp bài sớm, cần kiểm tra lại các điều kiện đề bài",
    ]);

    expect(result.strengths).toEqual([
      "Làm bài tập trung cao độ, thái độ rất nghiêm túc",
      "Nắm chắc kiến thức trọng tâm và cú pháp các câu lệnh",
    ]);
    expect(result.improvements).toEqual([
      "Cần chú ý đọc kỹ yêu cầu đề thi, tránh làm vội bỏ sót câu nhỏ",
      "Đôi lúc còn nôn nóng nộp bài sớm, cần kiểm tra lại các điều kiện đề bài",
    ]);
  });

  it("should restore observations preferring saved DB data and falling back to localStorage draft", () => {
    // 1. Có dữ liệu DB → ưu tiên DB
    expect(
      restoreInitialObservations(
        ["Nắm chắc kiến thức trọng tâm"],
        ["Cần chú ý đọc kỹ đề"],
        JSON.stringify(["Nháp cũ"])
      )
    ).toEqual(["Nắm chắc kiến thức trọng tâm", "Cần chú ý đọc kỹ đề"]);

    // 2. DB trống (chưa bấm Lưu) → khôi phục từ nháp localStorage
    expect(
      restoreInitialObservations(
        [],
        [],
        JSON.stringify(["Thái độ làm bài nghiêm túc", "Cần rèn luyện thêm"])
      )
    ).toEqual(["Thái độ làm bài nghiêm túc", "Cần rèn luyện thêm"]);

    // 3. Nháp đã bị xóa rỗng hoặc hỏng JSON → trả []
    expect(restoreInitialObservations([], [], "[]")).toEqual([]);
    expect(restoreInitialObservations(undefined, undefined, "{invalid")).toEqual([]);
  });
});

