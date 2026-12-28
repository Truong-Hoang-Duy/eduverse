// Lưu / đọc Bảng Đánh Giá Năng Lực (9 tiêu chí ĐNL + điểm Demo + Thư MindX) ở
// cột `student_reviews.final_evaluation` (jsonb). Hàm THUẦN — dùng chung cho
// Server Action (kiểm tra dữ liệu form) lẫn client (đọc dòng DB / localStorage).
//
// Dữ liệu jsonb có thể là bản cũ / bị sửa tay → KHÔNG tin cấu trúc: chuẩn hóa
// lại từng trường, bỏ khóa lạ, kẹp điểm vào đúng thang.

import { DEMO_KEY_MAX_ANY, type DemoRubric } from "@/lib/demo-rubrics";
import {
  calculateDemoTotal,
  calculateGrandTotal,
  DEMO_SCORE_CRITERIA,
  type DemoScoreBreakdown,
  distributeScores,
  DNL_CRITERIA,
  type DnlCriterionEvaluation,
  type FinalPresentationEvaluation,
  type MindxLetterEvaluation,
  scoreToLevel,
} from "@/lib/presentation-evaluation";

/** Tên field trong form "Lưu nhận xét". */
export const FINAL_EVALUATION_FIELD = "final_evaluation";

/** Trần độ dài chuỗi JSON gửi lên (9 nhận xét + thư MindX thực tế ~10–15 KB). */
export const MAX_FINAL_EVALUATION_JSON_LENGTH = 100_000;
const MAX_TEXT_LENGTH = 8_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown): string {
  return typeof value === "string" ? value.slice(0, MAX_TEXT_LENGTH) : "";
}

function readNumber(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseDemoScore(raw: unknown, demoRubric?: DemoRubric): DemoScoreBreakdown {
  const defaults = distributeScores(7.0, demoRubric);
  const rec = isRecord(raw) ? raw : {};
  const knowledge = readNumber(rec.knowledge_score);
  const parts: DemoScoreBreakdown = {
    ...defaults,
    knowledge_score:
      knowledge === null ? defaults.knowledge_score : clamp(knowledge, 0, 5),
  };
  // Known course → clamp to its LMS rubric. Unknown (course-agnostic reads)
  // → the largest max any course allows, so a valid CSA 0.75 is not cut to
  // CSI's 0.5.
  for (const c of DEMO_SCORE_CRITERIA) {
    const v = readNumber(rec[c.key]);
    const max = demoRubric ? demoRubric.maxScores[c.key] : DEMO_KEY_MAX_ANY[c.key];
    parts[c.key] = v === null ? defaults[c.key] : clamp(v, 0, max);
  }
  // Tổng luôn tính lại từ thành phần — không tin tổng lưu sẵn.
  const demoTotal = calculateDemoTotal(parts);
  return {
    ...parts,
    demo_total: demoTotal,
    total: calculateGrandTotal(parts.knowledge_score, demoTotal),
  };
}

function parseDnlEvaluations(
  raw: unknown
): Record<string, DnlCriterionEvaluation> {
  const rec = isRecord(raw) ? raw : {};
  const result: Record<string, DnlCriterionEvaluation> = {};
  for (const c of DNL_CRITERIA) {
    const item = isRecord(rec[c.key]) ? (rec[c.key] as Record<string, unknown>) : {};
    const score = readNumber(item.score);
    const safeScore = score === null ? 4 : Math.round(clamp(score, 1, 5));
    result[c.key] = {
      score: safeScore,
      level: scoreToLevel(safeScore),
      comment: readText(item.comment),
    };
  }
  return result;
}

function parseMindxLetter(raw: unknown): MindxLetterEvaluation {
  const rec = isRecord(raw) ? raw : {};
  return {
    learned_from_mindx: readText(rec.learned_from_mindx),
    suggestions_from_mindx: readText(rec.suggestions_from_mindx),
    future_direction: readText(rec.future_direction),
  };
}

/**
 * Chuẩn hóa một giá trị bất kỳ (dòng jsonb DB, JSON localStorage) thành
 * `FinalPresentationEvaluation`. Trả `null` khi không phải bảng đánh giá
 * (không phải object, hoặc thiếu hẳn `dnl_evaluations` lẫn `demo_score`).
 */
export function parseFinalEvaluation(
  raw: unknown,
  demoRubric?: DemoRubric
): FinalPresentationEvaluation | null {
  if (!isRecord(raw)) return null;
  if (!isRecord(raw.dnl_evaluations) && !isRecord(raw.demo_score)) return null;
  return {
    comment: readText(raw.comment),
    demo_score: parseDemoScore(raw.demo_score, demoRubric),
    dnl_evaluations: parseDnlEvaluations(raw.dnl_evaluations),
    mindx_letter: parseMindxLetter(raw.mindx_letter),
  };
}

/**
 * Đọc field `final_evaluation` của form lưu nhận xét:
 * - field KHÔNG có trong form → `{ kind: "keep" }` (không đụng cột DB).
 * - chuỗi rỗng → `{ kind: "clear" }` (ghi null).
 * - JSON hợp lệ → `{ kind: "set", value }`.
 * - JSON hỏng / quá dài / sai cấu trúc → `{ kind: "invalid" }`.
 */
export type FinalEvaluationFormValue =
  | { kind: "keep" }
  | { kind: "clear" }
  | { kind: "set"; value: FinalPresentationEvaluation }
  | { kind: "invalid" };

export function readFinalEvaluationFormValue(
  entry: FormDataEntryValue | null
): FinalEvaluationFormValue {
  if (entry === null) return { kind: "keep" };
  if (typeof entry !== "string") return { kind: "invalid" };
  const text = entry.trim();
  if (!text) return { kind: "clear" };
  if (text.length > MAX_FINAL_EVALUATION_JSON_LENGTH) return { kind: "invalid" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { kind: "invalid" };
  }
  const value = parseFinalEvaluation(parsed);
  return value ? { kind: "set", value } : { kind: "invalid" };
}

/** Hai bảng đánh giá có cùng nội dung không (so sau khi chuẩn hóa). */
export function isSameFinalEvaluation(
  a: FinalPresentationEvaluation | null,
  b: FinalPresentationEvaluation | null
): boolean {
  if (!a || !b) return a === b;
  return (
    JSON.stringify(parseFinalEvaluation(a)) ===
    JSON.stringify(parseFinalEvaluation(b))
  );
}
