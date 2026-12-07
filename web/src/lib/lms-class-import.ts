/**
 * Helper thuần (dùng chung client + server) cho luồng tạo lớp cố định trên
 * CodeLuma từ MindX LMS (nút "➕ Tạo lớp" ở Buổi 1) và đối chiếu mã lớp 2 chiều.
 */

import type { LmsImportedSession } from "@/lib/lms-bridge";
import { formatToFlags } from "@/lib/session-format";

/**
 * Kiểm tra mã lớp trong hàng đợi CodeLuma có khớp lớp đang mở trên MindX LMS không.
 * - Hỗ trợ khớp chính xác ("ONL-CSA29" === "ONL-CSA29").
 * - Hỗ trợ khớp mã rút gọn CodeLuma nằm trong mã đầy đủ LMS ("CSA29" ↔ "ONL-CSA29",
 *   "PTB36" ↔ "BH-C4K-PTB36-ONL-HB").
 * - Khi CẢ HAI bên đều là mã đầy đủ nhiều đoạn (VD "ONL-CSA29" vs "BH-C4K-PTB36-ONL-HB"
 *   hoặc "BH-CSA06" vs "ONL-CSA06"), yêu cầu khớp chính xác để không nhận nhầm lớp.
 */
export function isSameLmsClassCode(
  codeA: string | null | undefined,
  codeB: string | null | undefined
): boolean {
  const a = String(codeA ?? "")
    .trim()
    .toUpperCase();
  const b = String(codeB ?? "")
    .trim()
    .toUpperCase();
  if (!a || !b) return true;
  if (a === b) return true;

  const tokensA: string[] = a.match(/[A-Z0-9]+/g) ?? [];
  const tokensB: string[] = b.match(/[A-Z0-9]+/g) ?? [];
  if (tokensA.length === 1 && tokensB.length > 1) {
    return tokensB.includes(tokensA[0]);
  }
  if (tokensB.length === 1 && tokensA.length > 1) {
    return tokensA.includes(tokensB[0]);
  }
  return false;
}

/**
 * Rút mã lớp chuẩn CodeLuma (dạng `<MÃ_KHÓA><SỐ>`, VD `CSA29`, `PTB36`) từ mã lớp
 * MindX LMS (VD `ONL-CSA29`, `BH-C4K-PTB36-ONL-HB`).
 */
export function extractShortClassCodeFromLms(
  lmsClassCode: string,
  knownCourseCodes: string[] = []
): string {
  const upper = String(lmsClassCode || "")
    .trim()
    .toUpperCase();
  if (!upper) return "";

  const tokens = upper.match(/[A-Z0-9]+/g) ?? [];
  const sortedCourses = [...knownCourseCodes]
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  // 1. Ưu tiên token khớp đúng `<knownCourseCode><1-3 chữ số>` (VD PTB36, CSA29)
  for (const courseCode of sortedCourses) {
    const escaped = courseCode.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`^${escaped}\\d{1,3}$`);
    const hit = tokens.find((t) => re.test(t));
    if (hit && /^[A-Z]{2,6}\d{1,3}$/.test(hit)) {
      return hit;
    }
  }

  // 2. Fallback: token bất kỳ có dạng 2-6 chữ cái + 1-3 chữ số (bỏ qua mã cơ sở kiểu C4K)
  const genericHit = tokens.find((t) => /^[A-Z]{2,6}\d{1,3}$/.test(t));
  return genericHit ?? "";
}

/** Bỏ dấu tiếng Việt an toàn (xử lý đ/Đ trước NFD). */
export function stripVietnameseDiacritics(input: string): string {
  return String(input || "")
    .normalize("NFC")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Sinh tên tài khoản học viên duy nhất (`^[a-z0-9._]{3,20}$`) từ họ tên tiếng Việt.
 * VD: "Nguyễn Minh Khôi" -> "khoi.nm" (trùng -> "khoi.nm2", "khoi.nm3"...).
 * Tự cập nhật `takenUsernames` để gọi liên tiếp cho cả lớp không bị trùng nhau.
 */
export function generateStudentUsername(
  fullName: string,
  takenUsernames: Set<string>
): string {
  const ascii = stripVietnameseDiacritics(fullName).toLowerCase();
  const words = ascii.match(/[a-z0-9]+/g) ?? [];

  let base = "";
  if (words.length >= 2) {
    const givenName = words[words.length - 1];
    const initials = words
      .slice(0, -1)
      .map((w) => w[0])
      .join("");
    base = `${givenName}.${initials}`;
  } else if (words.length === 1) {
    base = words[0];
  } else {
    base = "hocvien";
  }

  base = base.replace(/[^a-z0-9._]/g, "").slice(0, 17);
  while (base.length < 3) {
    base += "0";
  }

  let candidate = base;
  let suffix = 2;
  while (takenUsernames.has(candidate)) {
    const suffixStr = String(suffix);
    candidate = `${base.slice(0, 20 - suffixStr.length)}${suffixStr}`;
    suffix++;
  }

  takenUsernames.add(candidate);
  return candidate;
}

export interface CurriculumSessionTemplate {
  session_number: number;
  title: string | null;
  content: string | null;
  is_periodic_test?: boolean | null;
  is_project_period?: boolean | null;
  is_final_presentation?: boolean | null;
}

export interface MergedClassSessionRow {
  session_number: number;
  title: string;
  content: string | null;
  session_date: string | null;
  is_periodic_test: boolean;
  is_project_period: boolean;
  is_final_presentation: boolean;
}

function isGenericTitle(sessionNumber: number, title?: string | null): boolean {
  const trimmed = (title ?? "").trim();
  if (!trimmed) return true;
  return new RegExp(`^buổi\\s*${sessionNumber}$`, "i").test(trimmed);
}

/**
 * Gộp danh sách buổi học (`1..totalSessions`) khi tạo lớp mới từ MindX LMS:
 * - Ưu tiên tiêu đề, nội dung và hình thức buổi từ lớp nguồn giáo án cùng khóa trên CodeLuma.
 * - Ô nào lớp nguồn chưa có (hoặc GV không chọn lớp nguồn) thì tự bổ sung từ LMS slots.
 * - Ngày học (`session_date`) luôn lấy từ lịch thật của lớp mới trên MindX LMS.
 */
export function buildSessionsForNewClassFromLms(input: {
  totalSessions: number;
  curriculumSessions: CurriculumSessionTemplate[];
  lmsSessions: LmsImportedSession[];
}): MergedClassSessionRow[] {
  const total = Math.min(100, Math.max(1, Math.round(input.totalSessions || 14)));
  const currByNum = new Map(
    input.curriculumSessions.map((s) => [s.session_number, s])
  );
  const lmsByNum = new Map(
    input.lmsSessions.map((s) => [s.sessionNumber, s])
  );

  const rows: MergedClassSessionRow[] = [];
  for (let n = 1; n <= total; n++) {
    const curr = currByNum.get(n);
    const lms = lmsByNum.get(n);

    const currTitle = (curr?.title ?? "").trim();
    const lmsTitle = (lms?.title ?? "").trim();
    const title = !isGenericTitle(n, currTitle)
      ? currTitle
      : !isGenericTitle(n, lmsTitle)
        ? lmsTitle
        : `Buổi ${n}`;

    const currContent = (curr?.content ?? "").trim();
    const lmsContent = (lms?.content ?? "").trim();
    const content = currContent || lmsContent || null;

    const lmsDate = (lms?.sessionDate ?? "").trim();
    const sessionDate = /^\d{4}-\d{2}-\d{2}$/.test(lmsDate) ? lmsDate : null;

    let isPeriodicTest = false;
    let isProjectPeriod = false;
    let isFinalPresentation = false;

    if (curr) {
      isPeriodicTest = Boolean(curr.is_periodic_test);
      isProjectPeriod = Boolean(curr.is_project_period);
      isFinalPresentation = Boolean(curr.is_final_presentation);
    } else if (lms?.sessionFormat) {
      const flags = formatToFlags(lms.sessionFormat);
      isPeriodicTest = flags.isPeriodicTest;
      isProjectPeriod = flags.isProjectPeriod;
      isFinalPresentation = flags.isFinalPresentation;
    } else {
      isPeriodicTest = n === 5 || n === 9;
      isFinalPresentation = n === 14 && total >= 14;
    }

    rows.push({
      session_number: n,
      title,
      content,
      session_date: sessionDate,
      is_periodic_test: isPeriodicTest,
      is_project_period: isProjectPeriod,
      is_final_presentation: isFinalPresentation,
    });
  }

  return rows;
}
