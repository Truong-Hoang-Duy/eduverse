/**
 * Cầu nối dữ liệu & helper thuần cho luồng chấm bài tập liên kết 2 chiều
 * giữa MindX LMS (tab Submission / Mark Submission) và CodeLuma (/teacher/assignments).
 *
 * Nguyên tắc kiến trúc:
 * - 0 lưu DB, 0 upload Supabase Storage.
 * - Bytes file bài nộp chỉ đi qua RAM / bộ nhớ phiên của Extension rồi xóa ngay sau khi chấm.
 * - localStorage chỉ giữ nháp metadata + điểm/nhận xét nhẹ (vài KB), tự xóa sạch ngay khi đẩy về LMS.
 */

import type { GradeResult, GradingMode } from "@/lib/actions/grading";
import { isLmsBridgeInstalled } from "@/lib/lms-bridge";
import {
  MISSING_PRACTICE_TEXT,
  MISSING_QUIZ_TEXT,
} from "@/lib/grading-copy-text";
import {
  extractShortClassCodeFromLms,
  stripVietnameseDiacritics,
} from "@/lib/lms-class-import";

export const LMS_HW_LOCAL_DRAFT_KEY = "codeluma_lms_hw_batch_draft_v1";

/** Điểm dưới 50/100 trên MindX LMS sẽ tự chuyển sang chế độ "Request redo submission" (không điền điểm, chỉ điền lý do cần làm lại). */
export const LMS_REDO_SCORE_THRESHOLD = 50;

export const LMS_REDO_REASON_HEADER =
  "Bài nộp hiện chưa đạt yêu cầu nên thầy gửi lại để em chỉnh sửa và nộp lại bài. Lý do cần làm lại:";

export interface LmsHomeworkAttachmentRef {
  name: string;
  url: string;
}

export interface LmsHomeworkFetchedFile {
  name: string;
  mimeType: string;
  contentB64: string;
  size: number;
}

export interface LmsParsedSubmissionTitle {
  classCode: string;
  sessionNumber: number | null;
  studentName: string;
  taskTitle: string;
}

export interface LmsCatalogCourse {
  id: string;
  code: string;
  name: string;
}

export interface LmsCatalogAssignment {
  id: string;
  courseId: string;
  courseCode: string;
  sessionNumber: number;
  title: string;
}

export interface LmsBatchHomeworkItem {
  key: string;
  studentLessonKey: string;
  submissionId?: string;
  rawTitle: string;
  classCode: string;
  courseName?: string;
  courseShortName?: string;
  sessionNumber: number | null;
  studentName: string;
  taskTitle: string;
  /** Tổng số ô bài tập thực hành của buổi đó trên LMS (VD Submitted(2/2) -> 2). */
  totalTasks?: number;
  /** Phạm vi câu/bài cần chấm riêng ("" = toàn bộ đề, "1" = chỉ Câu/Bài 1, "2" = chỉ Câu/Bài 2...). */
  targetTask?: string;
  submittedLate?: boolean;
  attachments: LmsHomeworkAttachmentRef[];
  /** Chỉ tồn tại trong RAM khi vừa nhận từ Extension; không bao giờ ghi xuống localStorage. */
  fetchedFiles?: LmsHomeworkFetchedFile[];
  fetchError?: string;
}

export interface LmsBatchHomeworkPayload {
  batchId: string;
  classCode: string;
  courseName?: string;
  courseShortName?: string;
  exportedAt: string;
  items: LmsBatchHomeworkItem[];
}

export interface LmsHomeworkGradePayload {
  key: string;
  studentLessonKey: string;
  submissionId?: string;
  classCode: string;
  sessionNumber: number | null;
  studentName: string;
  taskTitle: string;
  score: number;
  requestRedo?: boolean;
  noteText: string;
  assignmentTitle?: string;
  gradedAt: string;
}

export interface LmsHomeworkLocalDraftRow {
  key: string;
  studentLessonKey: string;
  submissionId?: string;
  rawTitle: string;
  classCode: string;
  courseName?: string;
  courseShortName?: string;
  sessionNumber: number | null;
  studentName: string;
  taskTitle: string;
  totalTasks?: number;
  targetTask?: string;
  submittedLate?: boolean;
  attachmentNames: string[];
  courseId: string;
  assignmentId: string;
  status: "pending_files" | "ready" | "grading" | "graded" | "error";
  score: number | null;
  noteText: string;
  error?: string;
}

export interface LmsHomeworkLocalDraft {
  batchId: string;
  classCode: string;
  updatedAt: string;
  mode: GradingMode;
  rows: LmsHomeworkLocalDraftRow[];
}

function normalizeLookupToken(input: string): string {
  return stripVietnameseDiacritics(input)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * Bỏ tiền tố timestamp 10–14 chữ số của MindX LMS ở đầu tên file đính kèm
 * (VD: "1796534463053-BAO_CAO_THUC_HANH.ipynb" -> "BAO_CAO_THUC_HANH.ipynb")
 * để hiển thị gọn và giúp AI nhận diện đúng tên bài.
 */
export function cleanSubmissionAttachmentName(rawName: string): string {
  const trimmed = String(rawName || "").trim();
  if (!trimmed) return "bai-lam";

  let base = trimmed;
  try {
    // Nếu truyền vào cả URL hoặc path thì cắt lấy đoạn tên file cuối cùng
    const withoutQuery = trimmed.split(/[?#]/)[0] ?? trimmed;
    const lastSegment = withoutQuery.split("/").filter(Boolean).pop();
    if (lastSegment) {
      base = decodeURIComponent(lastSegment);
    }
  } catch {
    base = trimmed;
  }

  const stripped = base.replace(/^\d{10,15}[-_]+/, "").trim();
  return stripped || base;
}

const TASK_LABEL_PATTERN =
  /^(?:practice|homework|task|exercise|lab|checkpoint|quiz|assignment|project|bai\s*tap|thuc\s*hanh|phan|cau)\b/i;

export const LMS_TASK_SCOPE_OPTIONS: ReadonlyArray<{
  value: string;
  label: string;
}> = [
  { value: "", label: "Toàn bộ đề" },
  { value: "1", label: "Chỉ Câu / Bài 1" },
  { value: "2", label: "Chỉ Câu / Bài 2" },
  { value: "3", label: "Chỉ Câu / Bài 3" },
  { value: "4", label: "Chỉ Câu / Bài 4" },
  { value: "5", label: "Chỉ Câu / Bài 5" },
  { value: "6", label: "Chỉ Câu / Bài 6" },
];

/**
 * Tách số thứ tự bài tập từ nhãn task của MindX LMS:
 * VD:
 * - "Practice task 1" -> 1
 * - "Practice task (No 2)" -> 2
 * - "Bài tập 3" / "Câu 2" -> 3 / 2
 * - "ONL-CSA29 - Homework 4" (không có hậu tố task) -> null
 */
export function parseLmsTaskIndex(taskTitle?: string | null): number | null {
  const ascii = stripVietnameseDiacritics(String(taskTitle || ""))
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
  if (!ascii) return null;

  const match = ascii.match(
    /\b(?:practice\s*task|homework\s*task|task|exercise|lab|bai(?:\s*tap)?|cau|phan)\s*(?:\(\s*no\.?\s*(\d{1,2})\s*\)|(?:no\.?|so|#)?\s*(\d{1,2})\b)/i
  );
  if (!match) return null;

  const num = Number(match[1] || match[2]);
  if (!Number.isInteger(num) || num < 1 || num > 20) return null;
  return num;
}

/**
 * Suy luận phạm vi câu/bài cần chấm riêng trong đề tổng hợp:
 * - Nếu là task >= 2 (VD "Practice task 2") -> chắc chắn LMS đang tách đề thành nhiều ô nộp -> trả "2".
 * - Nếu là task 1 ("Practice task 1"):
 *   + Chỉ tách chấm riêng "1" khi biết buổi đó trên LMS có >= 2 ô nộp (`totalTasks >= 2`)
 *     hoặc trong cùng đợt gom bài có xuất hiện task khác của cùng buổi (`siblingTaskTitles` có task >= 2).
 *   + Nếu buổi đó trên LMS chỉ có 1 ô nộp duy nhất (`Submitted(1/1)`), trả `""` (chấm toàn bộ đề như bình thường).
 */
export function inferLmsTargetTask(input: {
  taskTitle?: string | null;
  totalTasks?: number | null;
  siblingTaskTitles?: Array<string | null | undefined>;
}): string {
  const idx = parseLmsTaskIndex(input.taskTitle);
  if (!idx || idx < 1) return "";
  if (idx >= 2) return String(idx);

  if (typeof input.totalTasks === "number" && input.totalTasks >= 2) {
    return "1";
  }

  if (Array.isArray(input.siblingTaskTitles)) {
    const hasOtherTask = input.siblingTaskTitles.some((sib) => {
      const sibIdx = parseLmsTaskIndex(sib);
      return sibIdx !== null && sibIdx !== idx;
    });
    if (hasOtherTask) {
      return "1";
    }
  }

  return "";
}

export function formatTargetTaskBadge(targetTask?: string | null): string {
  const trimmed = String(targetTask || "").trim();
  if (!trimmed) return "";
  if (/^\d{1,2}$/.test(trimmed)) return `Câu ${trimmed}`;
  return trimmed;
}

/**
 * Tách tiêu đề popup Mark Submission của MindX LMS:
 * VD:
 * - "BH-CSI04-Lesson 1-Đinh Duy Khôi-Practice task 1"
 * - "BH-C4K-PTB36-ONL-HB-Lesson 10-Nguyễn Minh Khôi-Practice task 2"
 * - "ONL-CSA29 - Homework 3 - Trần Văn An"
 */
export function parseLmsSubmissionTitle(
  rawTitle: string
): LmsParsedSubmissionTitle {
  const cleaned = String(rawTitle || "")
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ");

  if (!cleaned) {
    return {
      classCode: "",
      sessionNumber: null,
      studentName: "",
      taskTitle: "",
    };
  }

  const pivotRe =
    /^(.*?)\s*-\s*(?:lesson|homework|slot|session|buổi|buoi)\s*#?\s*(\d{1,2})\s*(?:-\s*(.*))?$/i;
  const match = cleaned.match(pivotRe);

  if (match) {
    const classCode = (match[1] ?? "").trim();
    const sessionNumber = Number(match[2]) || null;
    const rest = (match[3] ?? "").trim();

    if (!rest) {
      return { classCode, sessionNumber, studentName: "", taskTitle: "" };
    }

    const segments = rest
      .split(/\s*-\s*/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (segments.length === 1) {
      return {
        classCode,
        sessionNumber,
        studentName: segments[0],
        taskTitle: "",
      };
    }

    // Tìm điểm cắt giữa tên học viên và tên task (ưu tiên đoạn bắt đầu bằng từ khóa task)
    let splitIdx = -1;
    for (let i = 1; i < segments.length; i++) {
      const asciiSeg = stripVietnameseDiacritics(segments[i]);
      if (TASK_LABEL_PATTERN.test(asciiSeg)) {
        splitIdx = i;
        break;
      }
    }
    if (splitIdx === -1) {
      splitIdx = 1;
    }

    return {
      classCode,
      sessionNumber,
      studentName: segments.slice(0, splitIdx).join(" - "),
      taskTitle: segments.slice(splitIdx).join(" - "),
    };
  }

  // Fallback nếu tiêu đề không theo mẫu chuẩn nhưng có "Lesson N" / "Homework N" ở bất kỳ đâu
  const looseSession = cleaned.match(
    /\b(?:lesson|homework|slot|session|buổi|buoi)\s*#?\s*(\d{1,2})\b/i
  );
  const looseClass = cleaned.match(
    /\b(?:BH|ONL|HN|HCM|DN|HP|CT|SG|BD|NT)-[A-Z0-9-]{2,24}\b/i
  );

  return {
    classCode: looseClass ? looseClass[0].toUpperCase() : "",
    sessionNumber: looseSession ? Number(looseSession[1]) || null : null,
    studentName: "",
    taskTitle: cleaned,
  };
}

/**
 * Sinh khóa định danh chuẩn cho cặp (Lớp + Buổi + Học viên) — dùng để khớp ô
 * `Submitted(1/1)` trên bảng tổng hợp của LMS.
 */
export function buildLmsStudentLessonKey(input: {
  classCode?: string;
  sessionNumber?: number | null;
  studentName?: string;
  knownCourseCodes?: string[];
}): string {
  const shortClass =
    extractShortClassCodeFromLms(
      input.classCode ?? "",
      input.knownCourseCodes ?? []
    ) || normalizeLookupToken(input.classCode ?? "");
  const classPart = shortClass.toLowerCase();
  const sessPart = input.sessionNumber ? String(input.sessionNumber) : "0";
  const studentPart = normalizeLookupToken(input.studentName ?? "");
  return `${classPart}|s${sessPart}|${studentPart}`;
}

/**
 * Sinh khóa định danh chuẩn cho 1 task bài nộp cụ thể (Lớp + Buổi + Học viên + Task).
 */
export function buildLmsSubmissionKey(input: {
  classCode?: string;
  sessionNumber?: number | null;
  studentName?: string;
  taskTitle?: string;
  knownCourseCodes?: string[];
}): string {
  const base = buildLmsStudentLessonKey(input);
  const taskPart = normalizeLookupToken(input.taskTitle ?? "");
  return taskPart ? `${base}|${taskPart}` : base;
}

/**
 * Tự động khớp bài nộp MindX LMS với đúng Khóa học và Đề bài (Buổi N) trên CodeLuma.
 */
export function matchLmsHomeworkAssignment(input: {
  classCode: string;
  courseShortName?: string;
  courseName?: string;
  sessionNumber: number | null;
  courses: LmsCatalogCourse[];
  assignments: LmsCatalogAssignment[];
}): { courseId: string; assignmentId: string } {
  const { courses, assignments, sessionNumber } = input;
  if (courses.length === 0) {
    return { courseId: "", assignmentId: "" };
  }

  const knownCodes = courses.map((c) => c.code);
  const shortClass = extractShortClassCodeFromLms(input.classCode, knownCodes);
  const upperShortName = (input.courseShortName ?? "").trim().toUpperCase();
  const upperTokens =
    String(input.classCode || "")
      .toUpperCase()
      .match(/[A-Z0-9]+/g) ?? [];
  const normCourseName = normalizeLookupToken(input.courseName ?? "");

  // Sắp xếp mã khóa dài trước (VD "CSI" / "JSB" tránh khớp nhầm mã ngắn hơn)
  const sortedCourses = [...courses].sort(
    (a, b) => b.code.trim().length - a.code.trim().length
  );

  let matchedCourse: LmsCatalogCourse | undefined;

  // 1. Khớp chính xác courseShortName từ React props của LMS
  if (upperShortName) {
    matchedCourse = sortedCourses.find(
      (c) => c.code.trim().toUpperCase() === upperShortName
    );
  }

  // 2. Khớp từ mã lớp rút gọn (VD "CSI04" -> "CSI", "PTB36" -> "PTB")
  if (!matchedCourse && shortClass) {
    matchedCourse = sortedCourses.find((c) => {
      const code = c.code.trim().toUpperCase();
      if (!code) return false;
      const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`^${escaped}\\d*$`).test(shortClass);
    });
  }

  // 3. Khớp token bất kỳ trong mã lớp đầy đủ (VD "BH-CSI-04")
  if (!matchedCourse && upperTokens.length > 0) {
    matchedCourse = sortedCourses.find((c) => {
      const code = c.code.trim().toUpperCase();
      if (!code) return false;
      const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`^${escaped}\\d*$`);
      return upperTokens.some((tok) => re.test(tok));
    });
  }

  // 4. Fallback theo tên khóa học đầy đủ
  if (!matchedCourse && normCourseName) {
    matchedCourse = sortedCourses.find((c) => {
      const candidate = normalizeLookupToken(c.name);
      return (
        Boolean(candidate) &&
        (candidate === normCourseName ||
          candidate.includes(normCourseName) ||
          normCourseName.includes(candidate))
      );
    });
  }

  if (!matchedCourse) {
    return { courseId: "", assignmentId: "" };
  }

  let matchedAssignment: LmsCatalogAssignment | undefined;
  if (sessionNumber !== null && sessionNumber > 0) {
    matchedAssignment = assignments.find(
      (a) =>
        a.courseId === matchedCourse.id && a.sessionNumber === sessionNumber
    );
  }

  return {
    courseId: matchedCourse.id,
    assignmentId: matchedAssignment?.id ?? "",
  };
}

function normalizeBulletLine(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^[-•*]\s+/, "")
    .trim();
  return cleaned ? `- ${cleaned}` : "";
}

/**
 * Đồng bộ dòng mở đầu giải thích lý do làm lại bài theo ngưỡng điểm 50:
 * - Điểm < 50: tự chèn câu dẫn yêu cầu làm lại phía trên các gạch đầu dòng lý do (nếu chưa có).
 * - Điểm >= 50: tự gỡ câu dẫn yêu cầu làm lại (nếu trước đó hệ thống vừa chèn vào).
 */
export function syncLmsNoteForScoreThreshold(
  rawNoteText: string,
  score: number
): string {
  const trimmed = String(rawNoteText || "").trim();
  const isRedo = score < LMS_REDO_SCORE_THRESHOLD;

  const withoutHeader = trimmed
    .replace(
      /^Bài nộp hiện chưa đạt yêu cầu[^\n]*Lý do cần làm lại:\s*/i,
      ""
    )
    .trim();

  if (!isRedo) {
    return withoutHeader;
  }

  if (!withoutHeader) {
    return `${LMS_REDO_REASON_HEADER}\n- Bài làm chưa đúng hoặc chưa đủ yêu cầu của đề bài.`;
  }

  return `${LMS_REDO_REASON_HEADER}\n${withoutHeader}`;
}

/**
 * Chuyển kết quả chấm AI sang định dạng điền vào popup trên MindX LMS:
 * - Nếu điểm >= 50: chế độ `Mark Submission` — điền Score (0–100) + Note chỉ gồm các gạch đầu dòng nhận xét.
 * - Nếu điểm < 50: chế độ `Request redo submission` (`requestRedo: true`) — không điền Score,
 *   Note ghi rõ câu dẫn yêu cầu làm lại kèm các gạch đầu dòng giải thích lý do tại sao phải làm lại.
 */
export function formatGradeForLmsSubmission(grade: GradeResult): {
  score: number;
  requestRedo: boolean;
  noteText: string;
} {
  let score = 0;
  if (grade.score !== null && Number.isFinite(grade.score)) {
    score = Math.min(100, Math.max(0, Math.round(grade.score)));
  } else if (grade.quiz && grade.quiz.tong_so > 0) {
    score = Math.min(
      100,
      Math.max(0, Math.round((grade.quiz.so_dung / grade.quiz.tong_so) * 100))
    );
  }

  const lines: string[] = [];

  if (grade.quiz && grade.quiz.cau_hoi.length > 0) {
    const wrong = grade.quiz.cau_hoi.filter((q) => !q.dung);
    if (wrong.length === 0) {
      lines.push(
        `- Trắc nghiệm (${grade.quiz.so_dung}/${grade.quiz.tong_so}): Em làm đúng tất cả các câu.`
      );
    } else {
      lines.push(
        `- Trắc nghiệm: Đúng ${grade.quiz.so_dung}/${grade.quiz.tong_so} câu.`
      );
      for (const ans of wrong) {
        const chosen = ans.em_chon.trim()
          ? `em chọn ${ans.em_chon.trim()}`
          : "em bỏ trống";
        const right = ans.dap_an_dung.trim()
          ? `, đáp án đúng là ${ans.dap_an_dung.trim()}`
          : "";
        const why = ans.giai_thich.trim() ? ` (${ans.giai_thich.trim()})` : "";
        lines.push(`- Câu ${ans.cau}: ${chosen}${right}${why}`);
      }
    }
  }

  if (grade.quiz_missing && !(grade.quiz && grade.quiz.cau_hoi.length > 0)) {
    lines.push(`- ${MISSING_QUIZ_TEXT}`);
  }

  for (const bullet of grade.bullets) {
    const formatted = normalizeBulletLine(bullet);
    if (formatted) {
      lines.push(formatted);
    }
  }
  if (grade.practice_missing && grade.bullets.length === 0) {
    lines.push(`- ${MISSING_PRACTICE_TEXT}`);
  }

  const requestRedo = score < LMS_REDO_SCORE_THRESHOLD;
  const baseBullets = lines.join("\n");

  return {
    score,
    requestRedo,
    noteText: syncLmsNoteForScoreThreshold(baseBullets, score),
  };
}

// ---------- LocalStorage nháp nhẹ (KHÔNG lưu bytes file) ----------

export function saveLmsBatchDraftToLocalStorage(
  draft: LmsHomeworkLocalDraft
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LMS_HW_LOCAL_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

export function readLmsBatchDraftFromLocalStorage(): LmsHomeworkLocalDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LMS_HW_LOCAL_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LmsHomeworkLocalDraft;
    if (!parsed || !Array.isArray(parsed.rows) || parsed.rows.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearLmsBatchDraftFromLocalStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LMS_HW_LOCAL_DRAFT_KEY);
  } catch {
    // Bỏ qua
  }
}

// ---------- Cầu nối window.postMessage <-> content-codeluma.js ----------

/**
 * Đồng bộ danh mục Khóa học + Đề bài nhẹ (~2 KB) sang Chrome Extension để popup
 * trên MindX LMS hiển thị sẵn đúng đề bài tương ứng với Lesson N.
 */
export function syncAssignmentCatalogToLmsBridge(catalog: {
  courses: LmsCatalogCourse[];
  assignments: LmsCatalogAssignment[];
}): void {
  if (typeof window === "undefined") return;
  window.postMessage(
    {
      source: "codeluma-app",
      type: "SYNC_ASSIGNMENT_CATALOG",
      requestId: `cat-${Date.now()}`,
      catalog,
    },
    "*"
  );
}

/**
 * Đọc gói bài nộp hàng loạt vừa gom từ bảng Mark Submission trên MindX LMS.
 */
export function readLmsHomeworkBatchFromBridge(): Promise<{
  ok: boolean;
  installed: boolean;
  batch: LmsBatchHomeworkPayload | null;
  error?: string;
}> {
  if (typeof window === "undefined") {
    return Promise.resolve({
      ok: false,
      installed: false,
      batch: null,
      error: "Chỉ hỗ trợ trên trình duyệt.",
    });
  }

  if (!isLmsBridgeInstalled()) {
    return Promise.resolve({
      ok: false,
      installed: false,
      batch: null,
      error: "Chưa cài Chrome Extension CodeLuma → MindX LMS.",
    });
  }

  const requestId = `hw-batch-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return new Promise((resolve) => {
    let settled = false;

    function finish(res: {
      ok: boolean;
      installed: boolean;
      batch: LmsBatchHomeworkPayload | null;
      error?: string;
    }) {
      if (settled) return;
      settled = true;
      window.removeEventListener("message", onMsg);
      window.clearTimeout(timer);
      resolve(res);
    }

    function onMsg(event: MessageEvent) {
      if (event.source !== window) return;
      const data = event.data as
        | {
            source?: string;
            type?: string;
            requestId?: string;
            ok?: boolean;
            batch?: LmsBatchHomeworkPayload | null;
            error?: string;
          }
        | undefined;
      if (
        !data ||
        data.source !== "codeluma-lms-bridge" ||
        data.type !== "LMS_HW_BATCH_RESULT" ||
        data.requestId !== requestId
      ) {
        return;
      }
      finish({
        ok: Boolean(data.ok),
        installed: true,
        batch: data.batch ?? null,
        error: data.error || undefined,
      });
    }

    window.addEventListener("message", onMsg);
    const timer = window.setTimeout(() => {
      finish({
        ok: false,
        installed: true,
        batch: null,
        error:
          "Hãy Reload lại Chrome Extension CodeLuma → MindX LMS (v1.4.0) trên chrome://extensions rồi tải lại trang.",
      });
    }, 2000);

    window.postMessage(
      {
        source: "codeluma-app",
        type: "GET_LMS_HW_BATCH",
        requestId,
      },
      "*"
    );
  });
}

/** Xóa ngay gói bytes file bài nộp tạm trong Extension sau khi đã nạp vào RAM của trang. */
export function clearLmsHomeworkIncomingBatch(): void {
  if (typeof window === "undefined" || !isLmsBridgeInstalled()) return;
  window.postMessage(
    {
      source: "codeluma-app",
      type: "CLEAR_LMS_HW_BATCH",
      requestId: `clear-hw-batch-${Date.now()}`,
    },
    "*"
  );
}

/**
 * Đẩy danh sách điểm + lời nhận xét đã chấm sang Extension để tự điền vào popup
 * Mark Submission trên MindX LMS (và chuyển tab sang LMS nếu cần).
 */
export function pushLmsHomeworkResultsToBridge(
  payload: {
    classCode: string;
    results: LmsHomeworkGradePayload[];
  },
  options?: { focusLmsTab?: boolean; replaceAll?: boolean }
): Promise<{
  ok: boolean;
  installed: boolean;
  count: number;
  focusedTab: boolean;
  error?: string;
}> {
  if (typeof window === "undefined") {
    return Promise.resolve({
      ok: false,
      installed: false,
      count: 0,
      focusedTab: false,
      error: "Chỉ hỗ trợ trên trình duyệt.",
    });
  }

  if (!isLmsBridgeInstalled()) {
    return Promise.resolve({
      ok: false,
      installed: false,
      count: 0,
      focusedTab: false,
      error: "Chưa cài Chrome Extension CodeLuma → MindX LMS.",
    });
  }

  const requestId = `hw-push-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return new Promise((resolve) => {
    let settled = false;

    function finish(res: {
      ok: boolean;
      installed: boolean;
      count: number;
      focusedTab: boolean;
      error?: string;
    }) {
      if (settled) return;
      settled = true;
      window.removeEventListener("message", onMsg);
      window.clearTimeout(timer);
      resolve(res);
    }

    function onMsg(event: MessageEvent) {
      if (event.source !== window) return;
      const data = event.data as
        | {
            source?: string;
            type?: string;
            requestId?: string;
            ok?: boolean;
            count?: number;
            focusedTab?: boolean;
            error?: string;
          }
        | undefined;
      if (
        !data ||
        data.source !== "codeluma-lms-bridge" ||
        data.type !== "PUSH_LMS_HW_RESULTS_DONE" ||
        data.requestId !== requestId
      ) {
        return;
      }
      finish({
        ok: Boolean(data.ok),
        installed: true,
        count: Number(data.count ?? 0),
        focusedTab: Boolean(data.focusedTab),
        error: data.error || undefined,
      });
    }

    window.addEventListener("message", onMsg);
    const timer = window.setTimeout(() => {
      finish({
        ok: false,
        installed: true,
        count: 0,
        focusedTab: false,
        error:
          "Extension không phản hồi — hãy Reload lại tiện ích CodeLuma → MindX LMS rồi F5 trang.",
      });
    }, 2000);

    window.postMessage(
      {
        source: "codeluma-app",
        type: "PUSH_LMS_HW_RESULTS",
        requestId,
        payload,
        replaceAll: options?.replaceAll ?? true,
        focusLmsTab: options?.focusLmsTab ?? true,
      },
      "*"
    );
  });
}

/** Xóa sạch kết quả bài tập tạm đang chờ điền trong Extension. */
export function clearLmsHomeworkResultsFromBridge(): void {
  if (typeof window === "undefined" || !isLmsBridgeInstalled()) return;
  window.postMessage(
    {
      source: "codeluma-app",
      type: "CLEAR_LMS_HW_RESULTS",
      requestId: `clear-hw-res-${Date.now()}`,
    },
    "*"
  );
}
