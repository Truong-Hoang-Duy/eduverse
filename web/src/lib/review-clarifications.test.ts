import { describe, expect, it } from "vitest";

import {
  buildCoreClarificationQuestions,
  buildInitialClarificationAnswers,
  clarificationsStorageKey,
  CUSTOM_CLARIFICATION_OPTION_ID,
  formatClarificationsForAi,
  getActiveClarificationQuestions,
  readClarificationStateFromStorage,
} from "./review-clarifications";

describe("review-clarifications (missing & conflict pedagogical detector)", () => {
  it("asks all 7 general skill/habit questions when no parameters are passed in", () => {
    const questions = buildCoreClarificationQuestions({
      isFinalPresentation: false,
      sessionNumber: 5,
      selectedObservations: [],
      gradingSummary: "",
      priorReviews: [],
    });

    expect(questions).toHaveLength(7);
    const active = getActiveClarificationQuestions(questions);
    expect(active).toHaveLength(7);
    expect(active.every((q) => q.status === "missing")).toBe(true);
  });

  it("hides dimensions that are clearly passed in and only asks missing ones (with web slide hint for self-learning)", () => {
    const questions = buildCoreClarificationQuestions({
      isFinalPresentation: true,
      sessionNumber: 14,
      academicLevel: "kha",
      selectedObservations: [
        "Thuyết trình khá tự tin",
        "Demo tương đối ổn định",
        "Xử lý tốt tình huống khi demo",
        "Tác phong nghiêm túc, chỉn chu",
      ],
      gradingSummary:
        "Thuyết trình đặt câu hỏi trọng tâm dự đoán cửa hàng cà phê, tạo ra website để thuyết trình thay vì dùng PPT, tính sáng tạo cao, tuy nhiên chữ còn nhỏ.",
      project: {
        id: "proj-1",
        name: "Dự đoán doanh thu cửa hàng cà phê",
        description: "Phân tích dữ liệu cửa hàng cà phê",
        features: ["Dự đoán doanh thu"],
        extra_notes: "https://student.github.io/coffee_slides.html",
      },
      priorReviews: [
        { session_number: 1, strengths: ["Tập trung"], is_absent: false },
      ],
    });

    const active = getActiveClarificationQuestions(questions);
    const activeIds = active.map((q) => q.id);

    // Giao tiếp, giải quyết vấn đề, máy tính/kiến thức, sáng tạo và thái độ trên lớp đều đã rõ -> KHÔNG hỏi lại
    expect(activeIds).not.toContain("communication");
    expect(activeIds).not.toContain("problem_solving");
    expect(activeIds).not.toContain("computer_and_code");
    expect(activeIds).not.toContain("creativity");
    expect(activeIds).not.toContain("class_attitude");

    // Chỉ còn 2 thông tin chưa truyền trực tiếp: Tự học ngoài giờ & Bài tập về nhà
    expect(activeIds).toEqual(["self_learning", "homework_habit"]);

    const selfQ = active.find((q) => q.id === "self_learning");
    expect(selfQ?.status).toBe("missing");
    expect(selfQ?.recommendedOptionId).toBe("self_proactive");
    expect(selfQ?.statusReason).toContain("website thuyết trình");
  });

  it("returns 0 active questions when all 7 dimensions are clearly passed in without conflict", () => {
    const questions = buildCoreClarificationQuestions({
      isFinalPresentation: true,
      sessionNumber: 14,
      selectedObservations: [
        "Thuyết trình tự tin, lưu loát",
        "Demo mượt mà, ổn định",
        "Giải thích thuật toán mạch lạc",
        "Ý tưởng sáng tạo, độc đáo",
        "Tác phong nghiêm túc, chỉn chu",
      ],
      gradingSummary:
        "Em chủ động tự tìm hiểu thêm tài liệu ngoài bài giảng và hoàn thành đầy đủ BTVN suốt khóa.",
    });

    const active = getActiveClarificationQuestions(questions);
    expect(active).toHaveLength(0);
  });

  it("detects conflicting parameters and prioritizes conflict questions at the top", () => {
    const questions = buildCoreClarificationQuestions({
      isFinalPresentation: false,
      sessionNumber: 9,
      academicLevel: "gioi",
      selectedObservations: [
        "Làm bài tập trung cao độ, thái độ rất nghiêm túc",
        "Thường xuyên xao nhãng, thiếu tập trung khi làm bài",
        "Chủ động phát hiện và tự sửa lỗi khi chạy thử",
        "Còn bị động khi gặp lỗi phát sinh trong bài làm",
        "Thao tác máy tính và soạn thảo code thành thạo",
      ],
      gradingSummary:
        "Hoàn thành đầy đủ BTVN nhưng chưa làm bài tập về nhà (0/4 bài). Em tự tìm hiểu thêm tài liệu, hay phát biểu và có ý tưởng sáng tạo, độc đáo.",
    });

    const active = getActiveClarificationQuestions(questions);
    const conflictIds = active
      .filter((q) => q.status === "conflict")
      .map((q) => q.id);

    expect(conflictIds).toContain("homework_habit");
    expect(conflictIds).toContain("problem_solving");
    expect(conflictIds).toContain("class_attitude");
    expect(active[0]?.status).toBe("conflict");
  });

  it("formats selected & custom answers only for non-clear questions and strips legacy ai_* keys from storage", () => {
    const questions = buildCoreClarificationQuestions({
      isFinalPresentation: false,
      sessionNumber: 5,
      selectedObservations: ["Làm bài nghiêm túc, tập trung"],
      gradingSummary: "TRẮC NGHIỆM: 9/10. THỰC HÀNH: 90/100.",
    });

    const active = getActiveClarificationQuestions(questions);
    const initial = buildInitialClarificationAnswers(active, null);
    initial.homework_habit = { optionId: "hw_missing" };
    initial.communication = {
      optionId: CUSTOM_CLARIFICATION_OPTION_ID,
      customText: "Em ít tự phát biểu nhưng hỏi riêng thầy rất kỹ",
    };
    // Dù có câu trả lời cũ cho mục đã "clear" (`class_attitude`), hàm format vẫn bỏ qua không ghi đè chip mới
    initial.class_attitude = { optionId: "att_distracted" };

    const directives = formatClarificationsForAi({
      coreQuestions: questions,
      answers: initial,
    });

    expect(
      directives.some((d) =>
        d.includes("[ĐNL 08 - Thái độ luyện tập về nhà]: Giáo viên xác nhận em CHƯA")
      )
    ).toBe(true);
    expect(
      directives.some((d) =>
        d.includes("Em ít tự phát biểu nhưng hỏi riêng thầy rất kỹ")
      )
    ).toBe(true);
    expect(
      directives.some((d) => d.includes("[ĐNL 09 - Thái độ học tập trên lớp]"))
    ).toBe(false);

    const key = clarificationsStorageKey("sess-5", "stu-1");
    const fakeStore = new Map<string, string>([
      [
        key,
        JSON.stringify({
          answers: {
            homework_habit: { optionId: "hw_missing" },
            ai_deep_1: { optionId: "0" },
          },
        }),
      ],
    ]);
    const loaded = readClarificationStateFromStorage("sess-5", "stu-1", {
      getItem: (k: string) => fakeStore.get(k) ?? null,
    });
    expect(loaded?.answers.homework_habit?.optionId).toBe("hw_missing");
    expect(loaded?.answers.ai_deep_1).toBeUndefined();
  });
});
