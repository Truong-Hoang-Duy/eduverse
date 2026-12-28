/**
 * Phát hiện file bị phần mềm bảo mật (DLP) của doanh nghiệp mã hóa: trình duyệt
 * không được giải mã nên đọc ra bytes rác, upload lên là hỏng. Chặn sớm ở client
 * để báo cho người dùng ngay thay vì để AI trả lỗi khó hiểu.
 */
const ENCRYPTED_MARKERS = ["SECURE FILE", "This file is encrypted"];

export const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const MAGIC: Record<string, number[]> = {
  "image/png": [0x89, 0x50, 0x4e, 0x47],
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/gif": [0x47, 0x49, 0x46, 0x38],
  "application/pdf": [0x25, 0x50, 0x44, 0x46],
  // .docx là file ZIP — DLP mã hóa thì chữ ký PK biến mất, bắt được ngay ở đây.
  [DOCX_MIME]: [0x50, 0x4b, 0x03, 0x04],
};

/**
 * Đuôi file bài làm KHÔNG chấm được. Chủ trương là "mở thoải mái": mọi đuôi code
 * đều cho qua (ai-service decode ra text cho Gemini đọc), chỉ chặn thứ chắc chắn
 * vô nghĩa — file nén, file thực thi, media, và Office nhị phân đời cũ.
 * ⚠️ ai-service có bản đối chiếu ở `ai-service/app/storage.py` — sửa một bên
 * nhớ xem bên kia.
 */
const BLOCKED_EXTENSIONS: Record<string, string> = {
  doc: 'File "{name}" là Word đời cũ (.doc) — định dạng này không trích được chữ. Hãy mở bằng Word rồi "Lưu thành" .docx (hoặc .pdf) và thử lại.',
  xls: 'File "{name}" là Excel đời cũ (.xls) — hãy lưu lại thành .pdf rồi thử lại.',
  ppt: 'File "{name}" là PowerPoint đời cũ (.ppt) — hãy lưu lại thành .pdf rồi thử lại.',
};

/** Định dạng nén KHÔNG đọc được — chỉ .zip là giải nén được (`lib/zip.ts`). */
const OTHER_ARCHIVES = ["rar", "7z", "tar", "gz", "bz2", "xz"];

/** Đuôi gợi ý cho thuộc tính `accept` — chỉ là lọc UX, kéo thả vẫn kiểm lại. */
export const SUBMISSION_ACCEPT = [
  ".py", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".html", ".htm", ".css",
  ".scss", ".json", ".xml", ".yml", ".yaml", ".java", ".c", ".h", ".cpp", ".hpp",
  ".cs", ".php", ".rb", ".go", ".rs", ".kt", ".swift", ".dart", ".lua", ".r",
  ".sql", ".sh", ".bat", ".ipynb", ".vue", ".svelte", ".md", ".txt", ".csv",
  ".docx", ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".zip",
].join(",");

/**
 * Lý do phải BÁO LỖI TO cho file này, null nếu không cần.
 *
 * Chỉ dành cho lỗi người dùng ĐÁNG GIẢI THÍCH: chọn nhầm Word đời cũ, hay nén
 * bằng WinRAR. Rác trong thư mục (`node_modules`, ảnh asset...) thì bỏ IM LẶNG
 * qua `skipReasonFor` của `submission-files.ts` — hiện lỗi đỏ cho từng file rác
 * là làm GV hoảng vô ích.
 *
 * Thư mục và .zip KHÔNG còn bị chặn: cả hai giờ là đầu vào hợp lệ.
 */
export function unsupportedSubmissionReason(name: string): string | null {
  const parts = name.split(".");
  if (parts.length < 2 || !parts[parts.length - 1]) return null;

  const ext = parts[parts.length - 1].toLowerCase();
  const blocked = BLOCKED_EXTENSIONS[ext];
  if (blocked) {
    return blocked.replace("{name}", name);
  }
  if (OTHER_ARCHIVES.includes(ext)) {
    return `File "${name}" (.${ext}) không giải nén được — hệ thống chỉ đọc .zip. Hãy giải nén rồi thả cả thư mục vào, hoặc nén lại thành .zip.`;
  }
  return null;
}

/** Đuôi file "thật" — 1–8 ký tự chữ/số sau dấu chấm cuối. */
export function hasFileExtension(name: string): boolean {
  return /\.[a-z0-9]{1,8}$/i.test(name.trim());
}

function startsWithBytes(bytes: Uint8Array, sig: number[], offset = 0): boolean {
  return sig.every((b, i) => bytes[offset + i] === b);
}

/** Đuôi theo Content-Type khi bytes không tự nói lên được. */
const EXTENSION_BY_MIME: Record<string, string> = {
  "application/zip": ".zip",
  "application/x-zip-compressed": ".zip",
  "application/pdf": ".pdf",
  [DOCX_MIME]: ".docx",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "application/x-ipynb+json": ".ipynb",
};

/**
 * Gắn đuôi cho file bài nộp KHÔNG có đuôi, dựa vào nội dung.
 *
 * LMS đôi khi lưu file học viên nộp dưới tên là một UUID trần
 * (`1f0a3dbf-8d9e-...`). Mọi khâu phía sau đều nhận dạng file theo đuôi — giải
 * nén `.zip`, trích chữ `.docx`, đọc `.ipynb`, gửi PDF/ảnh dạng nhị phân — nên
 * thiếu đuôi thì file ZIP bị gửi thô cho AI như văn bản rác và chấm hỏng.
 *
 * `bytes` nên là TOÀN BỘ file: phân biệt .docx với .zip cần tìm tên
 * `word/document.xml` trong mục lục ZIP (nằm cuối file). Tên đã có đuôi thì giữ
 * nguyên; không nhận ra được gì thì cũng giữ nguyên.
 */
export function withSniffedExtension(
  name: string,
  mimeType: string,
  bytes: Uint8Array
): string {
  if (hasFileExtension(name)) return name;

  let ext = "";
  if (
    startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
    startsWithBytes(bytes, [0x50, 0x4b, 0x05, 0x06])
  ) {
    const listing = new TextDecoder("latin1").decode(bytes);
    ext = listing.includes("word/document.xml") ? ".docx" : ".zip";
  } else if (startsWithBytes(bytes, [0x25, 0x50, 0x44, 0x46])) {
    ext = ".pdf";
  } else if (startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47])) {
    ext = ".png";
  } else if (startsWithBytes(bytes, [0xff, 0xd8, 0xff])) {
    ext = ".jpg";
  } else if (startsWithBytes(bytes, [0x47, 0x49, 0x46, 0x38])) {
    ext = ".gif";
  } else if (
    startsWithBytes(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWithBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    ext = ".webp";
  } else {
    const head = bytes.slice(0, 4096);
    const isText = !head.includes(0);
    if (isText) {
      const text = new TextDecoder("utf-8")
        .decode(head)
        .replace(/^\uFEFF+/, "")
        .trimStart();
      // Jupyter/VS Code ghi "cells" đầu tiên, Colab ghi "nbformat" đầu tiên.
      const isNotebook =
        text.startsWith("{") && /"(?:cells|nbformat)"\s*:/.test(text);
      ext = isNotebook ? ".ipynb" : ".txt";
    } else {
      ext = EXTENSION_BY_MIME[mimeType.split(";")[0].trim().toLowerCase()] ?? "";
    }
  }

  return ext ? `${name.trim()}${ext}` : name;
}

/**
 * Nhận diện dấu vết DLP trong vài trăm byte đầu. Tách riêng khỏi
 * `checkFileReadable` để phía server (đọc file từ Storage, không có object File)
 * dùng lại được cùng một luật.
 */
export function looksEncrypted(head: Uint8Array): boolean {
  const asText = new TextDecoder("latin1").decode(head.slice(0, 512));
  return ENCRYPTED_MARKERS.some((m) => asText.includes(m));
}

/** Trả về thông báo lỗi tiếng Việt nếu file không đọc được, null nếu OK. */
export async function checkFileReadable(file: File): Promise<string | null> {
  const head = new Uint8Array(await file.slice(0, 512).arrayBuffer());

  if (looksEncrypted(head)) {
    return `File "${file.name}" đang bị phần mềm bảo mật của công ty mã hóa nên trình duyệt không đọc được nội dung thật. Hãy lưu file sang thư mục không bị mã hóa (VD Desktop cá nhân) hoặc dùng file .txt/.md, rồi thử lại.`;
  }

  const expected = MAGIC[file.type];
  if (expected && !expected.every((b, i) => head[i] === b)) {
    return `File "${file.name}" không phải ${file.type} hợp lệ — file có thể bị hỏng hoặc bị mã hóa. Hãy thử file khác.`;
  }

  return null;
}
