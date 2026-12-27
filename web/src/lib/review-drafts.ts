/**
 * Helper thuần (dùng chung client + server) cho việc lưu nháp, thu gom và gộp
 * quan sát quá trình làm đồ án (SPCK), quan sát bài kiểm tra và ghi chú riêng
 * của từng học viên theo buổi học.
 */

export const SPCK_NOTES_STORAGE_PREFIX = "eduverse_spck_notes_";
export const OBSERVATIONS_STORAGE_PREFIX = "eduverse_observations_";
export const STUDENT_NOTE_STORAGE_PREFIX = "eduverse_student_note_";
export const GRADING_SUMMARY_STORAGE_PREFIX = "eduverse_grading_summary_";

/**
 * Dấu phân tách dự phòng 0-downtime trong `student_reviews.student_note` khi DB live
 * chưa kịp chạy migration thêm cột `student_reviews.grading_summary`.
 */
export const GRADING_SUMMARY_FALLBACK_MARKER = "[__GRADING_SUMMARY__]";

/** CustomEvent đồng bộ ngay state các ReviewEditor sau khi SessionForm áp buổi trước. */
export const SYNC_REVIEW_DRAFTS_EVENT = "eduverse:sync-review-drafts";

export interface SyncReviewDraftsDetail {
  sessionId: string;
  studentNotes?: Record<string, string>;
  spckNotes?: Record<string, string[]>;
}

export interface StudentReviewDraft {
  spckNotes?: string[];
  observations?: string[];
  studentNote?: string;
  gradingSummary?: string;
}

export type SessionReviewDraftsMap = Record<string, StudentReviewDraft>;

const MAX_DRAFT_ITEMS = 100;
const MAX_ITEM_LENGTH = 500;
const MAX_STUDENT_NOTE_LENGTH = 2000;
const MAX_GRADING_SUMMARY_LENGTH = 8000;

export function spckNotesStorageKey(
  sessionId: string,
  studentId: string
): string {
  return `${SPCK_NOTES_STORAGE_PREFIX}${sessionId}_${studentId}`;
}

export function observationsStorageKey(
  sessionId: string,
  studentId: string
): string {
  return `${OBSERVATIONS_STORAGE_PREFIX}${sessionId}_${studentId}`;
}

export function studentNoteStorageKey(
  sessionId: string,
  studentId: string
): string {
  return `${STUDENT_NOTE_STORAGE_PREFIX}${sessionId}_${studentId}`;
}

export function gradingSummaryStorageKey(
  sessionId: string,
  studentId: string
): string {
  return `${GRADING_SUMMARY_STORAGE_PREFIX}${sessionId}_${studentId}`;
}

/**
 * Tách sạch `student_note` và `grading_summary` từ dữ liệu DB (ưu tiên cột riêng
 * `grading_summary`, đồng thời giải mã an toàn nếu dòng cũ đang lưu fallback trong `student_note`).
 */
export function splitStudentNoteAndGradingSummaryFallback(
  rawStudentNote: string | null | undefined,
  rawGradingSummary?: string | null | undefined
): { studentNote: string; gradingSummary: string } {
  const raw = rawStudentNote ?? "";
  const markerIdx = raw.indexOf(GRADING_SUMMARY_FALLBACK_MARKER);
  const cleanNote = (markerIdx >= 0 ? raw.slice(0, markerIdx) : raw).trim();
  const fallbackSummary =
    markerIdx >= 0
      ? raw.slice(markerIdx + GRADING_SUMMARY_FALLBACK_MARKER.length).trim()
      : "";
  const explicitSummary = (rawGradingSummary ?? "").trim();
  return {
    studentNote: cleanNote,
    gradingSummary: explicitSummary || fallbackSummary,
  };
}

/**
 * Đóng gói dự phòng `student_note` + `grading_summary` vào cột `student_note`
 * chỉ khi DB chưa chạy migration thêm cột `grading_summary`.
 */
export function encodeStudentNoteWithGradingSummaryFallback(
  studentNote: string | null | undefined,
  gradingSummary: string | null | undefined
): string | null {
  const cleanNote =
    splitStudentNoteAndGradingSummaryFallback(studentNote).studentNote;
  const cleanSummary = (gradingSummary ?? "").trim();
  if (!cleanSummary) return cleanNote || null;
  return cleanNote
    ? `${cleanNote}\n${GRADING_SUMMARY_FALLBACK_MARKER}\n${cleanSummary}`
    : `${GRADING_SUMMARY_FALLBACK_MARKER}\n${cleanSummary}`;
}

function sanitizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim().slice(0, MAX_ITEM_LENGTH);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= MAX_DRAFT_ITEMS) break;
  }
  return out;
}

function parseJsonStringArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    return sanitizeStringArray(JSON.parse(raw));
  } catch {
    return [];
  }
}

/**
 * Thu gom toàn bộ bản nháp quan sát SPCK, quan sát kiểm tra và ghi chú riêng
 * đang lưu trong `localStorage` cho một buổi học (keyed theo `studentId`).
 */
export function collectSessionReviewDrafts(
  sessionId: string,
  storage: Pick<Storage, "length" | "key" | "getItem">
): SessionReviewDraftsMap {
  if (!sessionId) return {};

  const spckPrefix = `${SPCK_NOTES_STORAGE_PREFIX}${sessionId}_`;
  const obsPrefix = `${OBSERVATIONS_STORAGE_PREFIX}${sessionId}_`;
  const notePrefix = `${STUDENT_NOTE_STORAGE_PREFIX}${sessionId}_`;
  const summaryPrefix = `${GRADING_SUMMARY_STORAGE_PREFIX}${sessionId}_`;

  const result: SessionReviewDraftsMap = {};

  const ensureEntry = (studentId: string): StudentReviewDraft => {
    const existing = result[studentId];
    if (existing) return existing;
    const created: StudentReviewDraft = {};
    result[studentId] = created;
    return created;
  };

  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key) continue;

    if (key.startsWith(spckPrefix)) {
      const studentId = key.slice(spckPrefix.length);
      if (!studentId) continue;
      const items = parseJsonStringArray(storage.getItem(key));
      if (items.length > 0) {
        ensureEntry(studentId).spckNotes = items;
      }
    } else if (key.startsWith(obsPrefix)) {
      const studentId = key.slice(obsPrefix.length);
      if (!studentId) continue;
      const items = parseJsonStringArray(storage.getItem(key));
      if (items.length > 0) {
        ensureEntry(studentId).observations = items;
      }
    } else if (key.startsWith(notePrefix)) {
      const studentId = key.slice(notePrefix.length);
      if (!studentId) continue;
      const note = (storage.getItem(key) ?? "")
        .trim()
        .slice(0, MAX_STUDENT_NOTE_LENGTH);
      if (note) {
        ensureEntry(studentId).studentNote = note;
      }
    } else if (key.startsWith(summaryPrefix)) {
      const studentId = key.slice(summaryPrefix.length);
      if (!studentId) continue;
      const summary = (storage.getItem(key) ?? "")
        .trim()
        .slice(0, MAX_GRADING_SUMMARY_LENGTH);
      if (summary) {
        ensureEntry(studentId).gradingSummary = summary;
      }
    }
  }

  return result;
}

/**
 * Parse chuỗi JSON bản nháp gửi từ client qua FormData ở Server Action.
 * Luôn trả về map hợp lệ (không ném lỗi khi dữ liệu rỗng hoặc hỏng).
 */
export function parseReviewDraftsMap(
  raw: string | null | undefined
): SessionReviewDraftsMap {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const out: SessionReviewDraftsMap = {};
    for (const [studentId, val] of Object.entries(
      parsed as Record<string, unknown>
    )) {
      if (!studentId || !val || typeof val !== "object" || Array.isArray(val)) {
        continue;
      }
      const rec = val as Record<string, unknown>;
      const spckNotes = sanitizeStringArray(rec.spckNotes);
      const observations = sanitizeStringArray(rec.observations);
      const studentNote =
        typeof rec.studentNote === "string"
          ? rec.studentNote.trim().slice(0, MAX_STUDENT_NOTE_LENGTH)
          : "";
      const gradingSummary =
        typeof rec.gradingSummary === "string"
          ? rec.gradingSummary.trim().slice(0, MAX_GRADING_SUMMARY_LENGTH)
          : "";

      if (
        spckNotes.length > 0 ||
        observations.length > 0 ||
        studentNote ||
        gradingSummary
      ) {
        out[studentId] = {
          ...(spckNotes.length > 0 ? { spckNotes } : {}),
          ...(observations.length > 0 ? { observations } : {}),
          ...(studentNote ? { studentNote } : {}),
          ...(gradingSummary ? { gradingSummary } : {}),
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * Gộp `gradingSummary` (Mô tả bài làm / Chấm bài AI / ghi chú sản phẩm) và
 * `studentNote` (Ghi chú riêng cũ) thành 1 nội dung thống nhất cho các buổi có
 * Đánh giá năng lực (`hasFinalEvaluation`: Buổi 5, 9, 14).
 *
 * - Giữ `gradingSummary` đứng trước, nối `studentNote` xuống dòng mới bên dưới.
 * - Không lặp lại nếu `studentNote` đã nằm sẵn trong `gradingSummary` (không phân biệt hoa/thường).
 */
export function mergeFinalEvaluationNote(
  gradingSummary: string | null | undefined,
  studentNote: string | null | undefined
): string {
  const summary = (gradingSummary ?? "").trim();
  const note = (studentNote ?? "").trim();
  if (!summary) return note;
  if (!note) return summary;

  const summaryLower = summary.toLowerCase();
  const noteLower = note.toLowerCase();
  if (summaryLower === noteLower || summaryLower.includes(noteLower)) {
    return summary;
  }
  if (noteLower.includes(summaryLower)) {
    return note;
  }
  return `${summary}\n${note}`.slice(0, MAX_GRADING_SUMMARY_LENGTH);
}

/**
 * Gộp ghi chú riêng của buổi hiện tại với ghi chú từ buổi trước:
 * - Giữ nguyên ghi chú buổi hiện tại lên trước (không xóa thứ GV đã ghi).
 * - Nếu ghi chú mới trùng hoặc đã nằm trong ghi chú cũ (không phân biệt hoa/thường)
 *   thì không lặp lại.
 * - Ghép trên 1 dòng bằng `"; "` để hiển thị gọn trong ô `<Input>`.
 */
export function mergeStudentNotes(
  currentNote: string | null | undefined,
  incomingNote: string | null | undefined
): string {
  const current = (currentNote ?? "").trim();
  const incoming = (incomingNote ?? "").trim();

  if (!current) return incoming;
  if (!incoming) return current;

  const currentLower = current.toLowerCase();
  const incomingLower = incoming.toLowerCase();
  if (currentLower === incomingLower || currentLower.includes(incomingLower)) {
    return current;
  }
  if (incomingLower.includes(currentLower)) {
    return incoming;
  }

  const splitSegments = (text: string): string[] =>
    text
      .split(/\s*;\s*|\r?\n+/)
      .map((part) => part.trim())
      .filter(Boolean);

  const merged: string[] = [];
  const addSegment = (seg: string) => {
    const segLower = seg.toLowerCase();
    if (merged.some((m) => m.toLowerCase().includes(segLower))) return;
    merged.push(seg);
  };

  for (const seg of splitSegments(current)) {
    addSegment(seg);
  }
  for (const seg of splitSegments(incoming)) {
    addSegment(seg);
  }

  return merged.join("; ").slice(0, MAX_STUDENT_NOTE_LENGTH);
}
