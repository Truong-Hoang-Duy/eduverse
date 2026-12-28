import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";

export const SPEC_BUCKET = "assignment-specs";

/** Trên bodySizeLimit 10MB của Server Action, chừa chỗ cho các field khác. */
export const SPEC_MAX_BYTES = 8 * 1024 * 1024;

/**
 * Trần cho tệp đính kèm (dữ liệu CSV/JSON...). Tệp này KHÔNG đi qua Server
 * Action (Vercel chặn body > 4.5MB): trình duyệt upload thẳng lên Storage.
 * 50MB = trần upload mặc định của gói Supabase Free.
 */
export const ATTACHMENT_MAX_BYTES = 50 * 1024 * 1024;

/**
 * Tổng file gửi qua form TẠO ĐỀ (Server Action). Vercel chặn request body
 * > 4.5MB trước khi tới action — vượt là cả trang sập, nên chặn ở client.
 */
export const CREATE_FORM_MAX_BYTES = 4 * 1024 * 1024;

/** Đọc tối đa từng này byte đầu file để xem trước (response Vercel ≤ 4.5MB). */
export const PREVIEW_MAX_BYTES = 512 * 1024;

/**
 * Path cho tệp đính kèm mới. Tiền tố số + "-att-" là định dạng mà
 * `getDisplayFileName` (web) và `_clean_spec_filename` (ai-service) bóc ra
 * tên gốc. `index` cộng vào mốc giờ để nhiều file cùng lượt không trùng path.
 */
export function buildAttachmentPath(
  courseId: string,
  fileName: string,
  index: number,
  now: number = Date.now()
): string {
  return `${courseId}/${now + index}-att-${sanitizeFileName(fileName)}`;
}

/** Path có đúng là tệp đính kèm thuộc khóa này (do `buildAttachmentPath` sinh)? */
export function isAttachmentPathOfCourse(path: string, courseId: string): boolean {
  const prefix = `${courseId}/`;
  if (!courseId || !path.startsWith(prefix)) return false;
  return /^\d+-att-[a-zA-Z0-9._-]+$/.test(path.slice(prefix.length));
}

/** "1.5 MB" / "27 KB" — hiển thị dung lượng cho GV. */
export function formatBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

/** Thông báo tiếng Việt cho lỗi Storage khi trình duyệt upload tệp đính kèm. */
export function describeAttachmentUploadError(
  fileName: string,
  message: string
): string {
  if (/maximum allowed size|too large|payload|413/i.test(message)) {
    return `File "${fileName}" vượt giới hạn dung lượng của kho lưu trữ — hãy nén thành .zip rồi tải lên lại.`;
  }
  if (/row-level security|unauthorized|403|jwt/i.test(message)) {
    return `Không có quyền tải "${fileName}" lên — hãy đăng nhập lại bằng tài khoản giáo viên.`;
  }
  return `Upload file "${fileName}" thất bại: ${message}`;
}

/**
 * Bỏ dòng cuối bị cắt dở khi chỉ đọc phần đầu file — để bảng CSV xem trước
 * không hiện một bản ghi hỏng.
 */
export function trimToWholeLines(text: string): string {
  const cut = text.lastIndexOf("\n");
  return cut > 0 ? text.slice(0, cut) : text;
}

type Client = SupabaseClient<Database>;

/** Kích thước thật của file từ header của response Range (206) hoặc trọn file (200). */
export function totalSizeFromHeaders(
  contentRange: string | null,
  contentLength: string | null
): number | null {
  const m = contentRange?.match(/\/(\d+)\s*$/);
  if (m) return Number(m[1]);
  if (contentLength && /^\d+$/.test(contentLength)) return Number(contentLength);
  return null;
}

/**
 * Đọc tối đa `maxBytes` đầu một file trong bucket đề bằng HTTP Range qua link
 * ký ngắn hạn — KHÔNG `.download()` cả file (CSV dữ liệu có thể vài chục MB).
 * Trả null nếu không đọc được.
 */
export async function readSpecHead(
  supabase: Client,
  path: string,
  maxBytes: number
): Promise<{ bytes: Uint8Array; truncated: boolean; totalBytes: number } | null> {
  const { data: signed } = await supabase.storage
    .from(SPEC_BUCKET)
    .createSignedUrl(path, 60);
  if (!signed?.signedUrl) return null;

  let resp: Response;
  try {
    resp = await fetch(signed.signedUrl, {
      headers: { Range: `bytes=0-${maxBytes - 1}` },
      cache: "no-store",
    });
  } catch (err) {
    console.error(`Không đọc được file đề ${path}:`, err);
    return null;
  }
  if (!resp.ok || !resp.body) return null;

  // Server có thể bỏ qua Range và trả cả file → tự dừng đọc khi đủ.
  const reader = resp.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  while (received <= maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
  }
  await reader.cancel().catch(() => undefined);

  const all = new Uint8Array(received);
  let offset = 0;
  for (const c of chunks) {
    all.set(c, offset);
    offset += c.length;
  }
  const bytes = all.slice(0, maxBytes);
  const total =
    totalSizeFromHeaders(
      resp.headers.get("content-range"),
      resp.headers.get("content-length")
    ) ?? received;
  return {
    bytes,
    truncated: received > maxBytes || total > bytes.length,
    totalBytes: Math.max(total, bytes.length),
  };
}

/** Đổi tên file an toàn cho Storage key (bỏ dấu, ký tự lạ). */
export function sanitizeFileName(name: string): string {
  return (
    name
      // đ/Đ phải xử lý RIÊNG: chúng là ký tự độc lập, KHÔNG phải d + dấu, nên
      // `normalize("NFD")` không tách ra được và chúng rơi vào nhánh "ký tự lạ"
      // → "đề bài" từng thành "_e_bai". Tên file tiếng Việt hay bắt đầu bằng "đề".
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
  );
}

/**
 * Xóa file đề khỏi Storage. Bảng DB tự cascade theo khóa ngoại, nhưng Storage thì
 * KHÔNG — xóa dòng mà quên file là bỏ rác vĩnh viễn trong bucket (đã dính một lần:
 * đề bị xóa từ 2026-07-15 mà file vẫn nằm đó đến 2026-07-16 mới phát hiện).
 * Gọi TRƯỚC khi xóa dòng, vì xóa dòng xong là mất đường tìm lại path.
 */
export async function removeSpecFiles(
  supabase: Client,
  paths: (string | null)[]
): Promise<void> {
  const files = paths.filter((p): p is string => Boolean(p));
  if (files.length === 0) return;

  const { error } = await supabase.storage.from(SPEC_BUCKET).remove(files);
  if (error) {
    // Không chặn việc xóa dòng: file rác còn hơn để lại đề hỏng người dùng
    // không xóa nổi. Log để còn dọn tay bằng scripts/check-storage.mjs.
    console.error(`Không xóa được file đề (${files.join(", ")}):`, error.message);
  }
}

/** Lấy path file đề của mọi assignment thuộc các khóa này. */
export async function specPathsOfCourses(
  supabase: Client,
  courseIds: string[]
): Promise<string[]> {
  if (courseIds.length === 0) return [];

  const { data: initialData, error } = await supabase
    .from("assignments")
    .select("spec_file_path, attachment_file_paths, instructions")
    .in("course_id", courseIds);

  let data = initialData;
  if (error || !data) {
    const fallback = await supabase
      .from("assignments")
      .select("spec_file_path, instructions")
      .in("course_id", courseIds);
    data = fallback.data as typeof data;
  }

  const paths: string[] = [];
  for (const a of data ?? []) {
    if (a.spec_file_path) paths.push(a.spec_file_path);
    const row = a as { attachment_file_paths?: string[]; instructions?: string };
    if (Array.isArray(row.attachment_file_paths)) {
      for (const p of row.attachment_file_paths) {
        if (p) paths.push(p);
      }
    }
    if (row.instructions) {
      const match = row.instructions.match(/<!--attachments:(\[.*?\])-->/);
      if (match) {
        try {
          const parsed = JSON.parse(match[1]);
          if (Array.isArray(parsed)) {
            for (const p of parsed) {
              if (p && typeof p === "string") paths.push(p);
            }
          }
        } catch {
          // ignore
        }
      }
    }
  }

  return paths;
}
