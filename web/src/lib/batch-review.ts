/**
 * Logic thuần cho tính năng "✨ Nhận xét lại tất cả" trên trang chi tiết buổi học.
 *
 * Gom đầy đủ tích chọn đã lưu + bản nháp localStorage của từng học viên theo đúng
 * hình thức buổi học (Thường / SPCK / Kiểm tra / Buổi 14), dựng `FormData` khớp
 * cả `saveReview` lẫn `saveSubstituteStudentReview`, và nhận diện lỗi cần dừng
 * sớm (hết quota, sai API key, hết phiên đăng nhập) để không đốt lượt AI vô ích.
 */

import { FINAL_EVALUATION_FIELD } from "@/lib/final-evaluation-storage";
import {
  type FinalPresentationEvaluation,
  splitObservationsByPolarity,
} from "@/lib/presentation-evaluation";
import {
  mergeFinalEvaluationNote,
  type StudentReviewDraft,
} from "@/lib/review-drafts";
import { splitSpckNotesByPolarity } from "@/lib/spck-evaluation";

export interface SavedReviewSlice {
  strengths: string[];
  improvements: string[];
  ai_generated_comment: string | null;
  is_absent: boolean;
  student_note?: string | null;
  grading_summary?: string | null;
}

export interface BatchStudentInputs {
  /** Giá trị lưu vào cột `strengths` trong DB. */
  saveStrengths: string[];
  /** Giá trị lưu vào cột `improvements` trong DB. */
  saveImprovements: string[];
  /** Ghi chú riêng sau khi ưu tiên nháp mới nhất (nếu có). */
  studentNote: string;
  /** Mô tả bài làm / kết quả Chấm bài AI hoặc ghi chú sản phẩm sau khi gộp nháp + DB. */
  gradingSummary: string;
  /** Mảng quan sát gửi vào `projectProgressNotes` khi `isProjectPeriod`. */
  projectProgressNotes: string[];
  /** Chuỗi quan sát gộp gửi vào `presentationNotes` khi `hasFinalEvaluation`. */
  presentationNotes: string;
}

function mergeUniqueCaseInsensitive(a: string[], b: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...a, ...b]) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export function resolveBatchStudentInputs(params: {
  saved: SavedReviewSlice | null;
  draft?: StudentReviewDraft;
  isProjectPeriod: boolean;
  hasFinalEvaluation: boolean;
}): BatchStudentInputs {
  const { saved, draft, isProjectPeriod, hasFinalEvaluation } = params;
  const savedStrengths = saved?.strengths ?? [];
  const savedImprovements = saved?.improvements ?? [];
  const studentNote =
    (draft?.studentNote ?? "").trim() || (saved?.student_note ?? "").trim();
  const gradingSummary =
    (draft?.gradingSummary ?? "").trim() ||
    (saved?.grading_summary ?? "").trim();

  if (hasFinalEvaluation) {
    const mergedObs = mergeUniqueCaseInsensitive(
      [...savedStrengths, ...savedImprovements],
      draft?.observations ?? []
    );
    const split = splitObservationsByPolarity(mergedObs);
    const unifiedGradingSummary = mergeFinalEvaluationNote(
      gradingSummary,
      studentNote
    );
    const presentationNotes = mergedObs.join(". ");

    return {
      saveStrengths: split.strengths,
      saveImprovements: split.improvements,
      studentNote: "",
      gradingSummary: unifiedGradingSummary,
      projectProgressNotes: [],
      presentationNotes,
    };
  }

  if (isProjectPeriod) {
    const mergedSpck = mergeUniqueCaseInsensitive(
      [...savedStrengths, ...savedImprovements],
      draft?.spckNotes ?? []
    );
    const split = splitSpckNotesByPolarity(mergedSpck);

    return {
      saveStrengths: split.strengths,
      saveImprovements: split.improvements,
      studentNote,
      gradingSummary: "",
      projectProgressNotes: mergedSpck,
      presentationNotes: "",
    };
  }

  return {
    saveStrengths: savedStrengths,
    saveImprovements: savedImprovements,
    studentNote,
    gradingSummary: "",
    projectProgressNotes: [],
    presentationNotes: "",
  };
}

export function buildReviewSaveFormData(params: {
  sessionId: string;
  studentId: string;
  strengths: string[];
  improvements: string[];
  studentNote: string;
  gradingSummary?: string;
  aiComment: string;
  /** Bảng ĐNL vừa sinh — `undefined` = không gửi field (giữ nguyên cột DB). */
  finalEvaluation?: FinalPresentationEvaluation | null;
  extraHiddenFields?: Record<string, string>;
}): FormData {
  const fd = new FormData();
  fd.set("session_id", params.sessionId);
  fd.set("student_id", params.studentId);
  fd.set("is_absent", "false");
  fd.set("is_makeup_done", "false");
  fd.set("student_note", params.studentNote);
  if (params.gradingSummary !== undefined) {
    fd.set("grading_summary", params.gradingSummary);
  }
  fd.set("ai_comment", params.aiComment);
  if (params.finalEvaluation !== undefined) {
    fd.set(
      FINAL_EVALUATION_FIELD,
      params.finalEvaluation ? JSON.stringify(params.finalEvaluation) : ""
    );
  }
  for (const s of params.strengths) {
    fd.append("strengths", s);
  }
  for (const i of params.improvements) {
    fd.append("improvements", i);
  }
  if (params.extraHiddenFields) {
    for (const [k, v] of Object.entries(params.extraHiddenFields)) {
      fd.set(k, v);
    }
  }
  return fd;
}

const FATAL_BATCH_ERROR_PATTERNS = [
  "phiên đăng nhập hết hạn",
  "api key",
  "chưa cấu hình",
  "hết lượt",
  "hết hạn mức",
  "quota",
  "429",
  "ai đang bận",
  "503",
  "401",
  "unauthorized",
  "billing",
];

/** Trả về `true` nếu lỗi thuộc loại cấu hình/hạn mức sẽ lặp lại với mọi em tiếp theo. */
export function shouldStopBatchOnError(errorMessage: string | undefined): boolean {
  if (!errorMessage) return false;
  const lower = errorMessage.toLowerCase();
  return FATAL_BATCH_ERROR_PATTERNS.some((pattern) => lower.includes(pattern));
}
