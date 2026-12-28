/**
 * Tiện ích hỗ trợ quản lý đề bài (assignments).
 */

/**
 * Tính số buổi gợi ý tiếp theo cho đề bài của khóa học:
 * - Ưu tiên lấp chỗ trống nhỏ nhất bắt đầu từ buổi 1 (ví dụ đã có buổi 1, 2, 4 -> gợi ý 3).
 * - Nếu không có chỗ trống, trả về số buổi lớn nhất + 1 (ví dụ đã có 1, 2, 3 -> gợi ý 4).
 * - Nếu chưa có đề bài nào -> gợi ý 1.
 */
export function getNextSessionNumber(existingSessions: number[]): number {
  if (!existingSessions || existingSessions.length === 0) return 1;

  const validSessions = existingSessions.filter(
    (s) => typeof s === "number" && Number.isInteger(s) && s > 0
  );
  if (validSessions.length === 0) return 1;

  const set = new Set(validSessions);
  const max = Math.max(...validSessions);

  for (let i = 1; i <= max; i++) {
    if (!set.has(i)) return i;
  }

  return max + 1;
}

/**
 * Tự động tạo tiêu đề đề bài từ tên file upload:
 * - Cắt bỏ phần mở rộng đuôi file (.pdf, .docx, .txt, .md, ...)
 * - Thay thế các ký tự gạch dưới '_' bằng khoảng trắng
 * - Chuẩn hóa các khoảng trắng liên tiếp và cắt tỉa 2 đầu (trim)
 */
export function formatTitleFromFileName(fileName: string): string {
  if (!fileName || typeof fileName !== "string") return "";

  const trimmed = fileName.trim();
  const lastDot = trimmed.lastIndexOf(".");
  const rawName = lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed;

  return rawName.replace(/_+/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Rút gọn đường dẫn Storage thành tên file hiển thị sạch đẹp
 * (loại bỏ thư mục cha và tiền tố timestamp / att-).
 */
export function getDisplayFileName(path: string): string {
  if (!path || typeof path !== "string") return "";
  const raw = path.split("/").pop() ?? path;
  const parts = raw.split("-");
  if (parts.length >= 2 && /^\d+$/.test(parts[0])) {
    if (parts[1] === "att" && parts.length >= 3) {
      return parts.slice(2).join("-");
    }
    return parts.slice(1).join("-");
  }
  return raw;
}

const ATTACHMENT_META_PREFIX = "<!--attachments:";
const ATTACHMENT_META_SUFFIX = "-->";

/**
 * Đóng gói danh sách file đính kèm vào trường instructions (fallback an toàn nếu DB chưa có cột riêng).
 */
export function encodeInstructionsWithAttachments(
  instructions?: string | null,
  attachmentPaths?: string[] | null
): string | null {
  const clean = removeAttachmentMeta(instructions ?? "");
  const paths = (attachmentPaths ?? []).filter(Boolean);
  if (paths.length === 0) {
    return clean || null;
  }
  const meta = `${ATTACHMENT_META_PREFIX}${JSON.stringify(paths)}${ATTACHMENT_META_SUFFIX}`;
  return clean ? `${clean}\n${meta}` : meta;
}

/**
 * Trích xuất danh sách file đính kèm: ưu tiên cột DB, nếu rỗng thì giải mã từ instructions.
 */
export function extractAttachmentPaths(
  instructions?: string | null,
  dbAttachmentPaths?: string[] | null
): string[] {
  if (Array.isArray(dbAttachmentPaths) && dbAttachmentPaths.length > 0) {
    return dbAttachmentPaths;
  }
  if (!instructions || typeof instructions !== "string") {
    return [];
  }
  const startIdx = instructions.indexOf(ATTACHMENT_META_PREFIX);
  if (startIdx === -1) return [];
  const endIdx = instructions.indexOf(ATTACHMENT_META_SUFFIX, startIdx);
  if (endIdx === -1) return [];
  try {
    const jsonStr = instructions.slice(
      startIdx + ATTACHMENT_META_PREFIX.length,
      endIdx
    );
    const parsed = JSON.parse(jsonStr);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Làm sạch trường instructions khi hiển thị cho người dùng hoặc gửi sang AI
 * (loại bỏ phần metadata kỹ thuật của attachments).
 */
export function cleanInstructionsForDisplay(
  instructions?: string | null
): string {
  if (!instructions || typeof instructions !== "string") return "";
  return removeAttachmentMeta(instructions);
}

function removeAttachmentMeta(text: string): string {
  return text.replace(/<!--attachments:[\s\S]*?-->/g, "").trim();
}

/**
 * Kiểm tra tiêu đề đề bài có chứa từ khóa 'checkpoint' hoặc 'checkpoints' (không phân biệt hoa thường).
 * Các đề bài thỏa mãn điều kiện này được phép tạo link công khai cho học viên xem đề trực tiếp không cần đăng nhập.
 */
export function isCheckpointAssignment(
  title: string | null | undefined
): boolean {
  if (!title || typeof title !== "string") return false;
  return /(?:checkpoint|check\s+point)/i.test(title);
}

/**
 * Phần chấm MẶC ĐỊNH theo loại đề (GV vẫn đổi được mỗi lần chấm — quyết định
 * 2026-07-31 "chọn mỗi lần chấm, không lưu vào đề" vẫn giữ):
 * - Checkpoint (Buổi 5, 9...): đề luôn có TRẮC NGHIỆM + THỰC HÀNH → tick cả hai,
 *   phạm vi "Cả đề" (phần thực hành checkpoint chỉ có 1 đề bài; các ý 1, 2, 3
 *   bên trong là ý nhỏ của cùng bài, KHÔNG phải ô nộp riêng).
 * - Homework: chỉ có thực hành (soát 35 đề 2026-12-28, không đề nào có trắc nghiệm).
 */
export function defaultGradingParts(title: string | null | undefined): {
  gradePractice: boolean;
  gradeQuiz: boolean;
} {
  return isCheckpointAssignment(title)
    ? { gradePractice: true, gradeQuiz: true }
    : { gradePractice: true, gradeQuiz: false };
}

/**
 * Tạo mã định danh đề bài ngắn nhất có thể để học viên nhìn và gõ tay lên Chrome:
 * - Mã khóa toàn chữ cái (VD: PTB, CSA, JSB) + Buổi 5 -> "ptb5", "csa10", "jsb1" (không cần dấu gạch nối).
 * - Mã khóa có chứa chữ số (VD: C4K) + Buổi 5 -> "c4k-5" (tách rõ phần số của mã khóa và số buổi).
 */
export function buildShortSpecSlug(
  courseCode: string | null | undefined,
  sessionNumber: number | null | undefined
): string {
  const code = String(courseCode ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
  const session = Number(sessionNumber);
  if (!code || !Number.isInteger(session) || session <= 0) {
    return "";
  }
  return /^[a-z]+$/.test(code) ? `${code}${session}` : `${code}-${session}`;
}

/**
 * Tạo đường dẫn rút gọn `/d/<slug>` cho đề bài Checkpoint công khai (không cần token).
 * - `fileIndex` không truyền: đường dẫn gốc `/d/ptb5`
 * - `fileIndex = 0`: file đề chính `/d/ptb5/0`
 * - `fileIndex >= 1`: tệp đính kèm thứ N `/d/ptb5/1`
 */
export function buildPublicCheckpointShortPath(
  courseCode: string | null | undefined,
  sessionNumber: number | null | undefined,
  fallbackAssignmentId?: string,
  fileIndex?: number
): string {
  const slug =
    buildShortSpecSlug(courseCode, sessionNumber) ||
    String(fallbackAssignmentId ?? "").trim();
  if (!slug) return "/checkpoints";
  return typeof fileIndex === "number" && Number.isInteger(fileIndex) && fileIndex >= 0
    ? `/d/${slug}/${fileIndex}`
    : `/d/${slug}`;
}

/**
 * Phân tích bí danh `[Mã khóa][Số buổi]` (hỗ trợ cả `ptb5`, `ptb10`, `csa14`, `c4k-5`, `csa-buoi-5`, `ptb_checkpoint_9`).
 */
export function parseCourseSessionAlias(
  rawAlias: string | null | undefined
): { courseCode: string; sessionNumber: number } | null {
  const clean = String(rawAlias ?? "").trim();
  if (!clean) return null;

  // 1. Có dấu phân tách `-` hoặc `_` (hỗ trợ cả mã khóa chứa chữ số như `c4k-5`, `c4k-10`, `ptb-buoi-10`)
  const separated = clean.match(
    /^([a-zA-Z0-9]+)[-_]+(?:(?:checkpoint|checkpoints|cp|buoi|session)[-_]*)?(\d{1,2})$/i
  );
  if (separated) {
    const sessionNumber = Number(separated[2]);
    if (sessionNumber > 0) {
      return {
        courseCode: separated[1].toLowerCase(),
        sessionNumber,
      };
    }
  }

  // 2. Viết liền không dấu gạch (VD: `ptb5`, `ptb10`, `csa14`, `csabuoi5`)
  const compact = clean.match(/^([a-zA-Z]+?)(\d{1,2})$/);
  if (compact) {
    const rawCode = compact[1].replace(
      /(?:checkpoint|checkpoints|cp|buoi|session)$/i,
      ""
    );
    const sessionNumber = Number(compact[2]);
    if (rawCode && sessionNumber > 0) {
      return {
        courseCode: rawCode.toLowerCase(),
        sessionNumber,
      };
    }
  }

  return null;
}
