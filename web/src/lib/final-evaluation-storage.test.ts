import { describe, expect, it } from "vitest";

import { DEMO_RUBRICS } from "./demo-rubrics";
import {
  FINAL_EVALUATION_FIELD,
  isSameFinalEvaluation,
  MAX_FINAL_EVALUATION_JSON_LENGTH,
  parseFinalEvaluation,
  readFinalEvaluationFormValue,
} from "./final-evaluation-storage";
import {
  createDefaultFinalEvaluation,
  DNL_CRITERIA,
  type FinalPresentationEvaluation,
} from "./presentation-evaluation";

function sampleEvaluation(): FinalPresentationEvaluation {
  const ev = createDefaultFinalEvaluation("Nhận xét tổng");
  ev.dnl_evaluations.kien_thuc_tai_lop = {
    score: 5,
    level: "Giỏi",
    comment: "Em nắm chắc kiến thức trên lớp.",
  };
  ev.demo_score = {
    knowledge_score: 4,
    computational_thinking: 1.5,
    creative_thinking: 0.5,
    communication: 1,
    problem_solving: 1,
    computer_skills: 0.5,
    demo_total: 4.5,
    total: 8.5,
  };
  ev.mindx_letter = {
    learned_from_mindx: "Học Python",
    suggestions_from_mindx: "Tiếp tục luyện tập",
    future_direction: "Khoa học dữ liệu",
  };
  return ev;
}

describe("parseFinalEvaluation", () => {
  it("should keep a valid evaluation unchanged after normalizing", () => {
    const ev = sampleEvaluation();
    expect(parseFinalEvaluation(ev)).toEqual(ev);
  });

  it("should return null for values that are not an evaluation", () => {
    expect(parseFinalEvaluation(null)).toBeNull();
    expect(parseFinalEvaluation("text")).toBeNull();
    expect(parseFinalEvaluation([])).toBeNull();
    expect(parseFinalEvaluation({ comment: "chỉ có nhận xét" })).toBeNull();
  });

  it("should fill all 9 criteria, drop unknown keys and clamp scores", () => {
    const parsed = parseFinalEvaluation({
      dnl_evaluations: {
        kien_thuc_tai_lop: { score: 9, comment: "Rất tốt" },
        kien_thuc_tu_hoc: { score: 0, level: "Giỏi", comment: 123 },
        khoa_la: { score: 3, comment: "bỏ" },
      },
    });
    expect(parsed).not.toBeNull();
    const dnl = parsed?.dnl_evaluations ?? {};
    expect(Object.keys(dnl).sort()).toEqual(DNL_CRITERIA.map((c) => c.key).sort());
    expect(dnl.kien_thuc_tai_lop).toEqual({ score: 5, level: "Giỏi", comment: "Rất tốt" });
    // Nhãn luôn suy ra từ điểm, không tin nhãn lưu sẵn.
    expect(dnl.kien_thuc_tu_hoc).toEqual({ score: 1, level: "TB", comment: "" });
    expect(dnl.ky_nang_giao_tiep).toEqual({ score: 4, level: "Khá", comment: "" });
  });

  it("should recompute demo totals from parts instead of trusting stored totals", () => {
    const parsed = parseFinalEvaluation(
      {
      dnl_evaluations: {},
      demo_score: {
        knowledge_score: 4,
        computational_thinking: 5, // vượt trần 2.0
        creative_thinking: 0.5,
        communication: 1,
        problem_solving: 1,
        computer_skills: 0.5,
        demo_total: 99,
        total: 99,
      },
      },
      DEMO_RUBRICS.CSI
    );
    expect(parsed?.demo_score.computational_thinking).toBe(2);
    expect(parsed?.demo_score.demo_total).toBe(5);
    expect(parsed?.demo_score.total).toBe(9);
  });
});

describe("parseFinalEvaluation with course rubrics", () => {
  const stored = {
    dnl_evaluations: {},
    demo_score: {
      knowledge_score: 4,
      computational_thinking: 1.6,
      creative_thinking: 0.4,
      communication: 0.8,
      problem_solving: 0.75,
      computer_skills: 0.75,
    },
  };

  it("should keep a valid CSA 0.75 when the course is unknown", () => {
    const parsed = parseFinalEvaluation(stored);
    expect(parsed?.demo_score.computer_skills).toBe(0.75);
    expect(parsed?.demo_score.demo_total).toBe(4.3);
  });

  it("should clamp to the course rubric when it is known", () => {
    const parsed = parseFinalEvaluation(stored, DEMO_RUBRICS.CSI);
    expect(parsed?.demo_score.computer_skills).toBe(0.5);
    expect(parsed?.demo_score.demo_total).toBe(4.05);
  });
});

describe("readFinalEvaluationFormValue", () => {
  it("should keep the DB column when the field is not in the form", () => {
    expect(readFinalEvaluationFormValue(new FormData().get(FINAL_EVALUATION_FIELD))).toEqual({
      kind: "keep",
    });
  });

  it("should clear when the field is an empty string", () => {
    expect(readFinalEvaluationFormValue("  ")).toEqual({ kind: "clear" });
  });

  it("should accept a serialized evaluation", () => {
    const ev = sampleEvaluation();
    expect(readFinalEvaluationFormValue(JSON.stringify(ev))).toEqual({
      kind: "set",
      value: ev,
    });
  });

  it("should reject broken JSON, wrong shape or oversized payloads", () => {
    expect(readFinalEvaluationFormValue("{not json")).toEqual({ kind: "invalid" });
    expect(readFinalEvaluationFormValue(JSON.stringify({ a: 1 }))).toEqual({
      kind: "invalid",
    });
    expect(
      readFinalEvaluationFormValue("x".repeat(MAX_FINAL_EVALUATION_JSON_LENGTH + 1))
    ).toEqual({ kind: "invalid" });
  });
});

describe("isSameFinalEvaluation", () => {
  it("should treat equal content as saved and any edit as unsaved", () => {
    const saved = sampleEvaluation();
    const copy = JSON.parse(JSON.stringify(saved)) as FinalPresentationEvaluation;
    expect(isSameFinalEvaluation(copy, saved)).toBe(true);

    copy.dnl_evaluations.kien_thuc_tai_lop.comment = "Đã sửa";
    expect(isSameFinalEvaluation(copy, saved)).toBe(false);
  });

  it("should report unsaved when only one side exists", () => {
    expect(isSameFinalEvaluation(sampleEvaluation(), null)).toBe(false);
    expect(isSameFinalEvaluation(null, null)).toBe(true);
  });
});
