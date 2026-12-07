import { imageUrlError } from "@/lib/image-url";

/** Giới hạn 8 MB/ảnh: nằm gọn trong bodySizeLimit 10MB của Next.js và trần 32MB của ImgBB. */
export const PROJECT_IMAGE_MAX_BYTES = 8 * 1024 * 1024;

/** Chỉ chấp nhận ảnh bitmap phổ biến; từ chối SVG (tránh XSS) và file lạ. */
export const ALLOWED_PROJECT_IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/bmp",
]);

const ALLOWED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"];

export const PROJECT_IMAGE_ACCEPT =
  "image/png,image/jpeg,image/webp,image/gif,image/bmp,.png,.jpg,.jpeg,.webp,.gif,.bmp";

export interface ImageFileLike {
  name: string;
  type: string;
  size: number;
}

/** Kiểm tra file ảnh hợp lệ trước khi tải lên (dùng chung client & server). */
export function validateProjectImageFile(file: ImageFileLike): string | null {
  if (!file || file.size <= 0) {
    return "Tệp ảnh trống, không thể tải lên.";
  }
  if (file.size > PROJECT_IMAGE_MAX_BYTES) {
    return "Ảnh quá nặng (tối đa 8 MB). Hãy chụp lại hoặc giảm kích thước ảnh.";
  }

  const mime = file.type.trim().toLowerCase();
  const lowerName = file.name.trim().toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );

  if (mime === "image/svg+xml" || lowerName.endsWith(".svg")) {
    return "Không hỗ trợ định dạng SVG. Hãy dùng ảnh PNG, JPG hoặc WebP.";
  }

  if (mime && ALLOWED_PROJECT_IMAGE_MIME_TYPES.has(mime)) {
    return null;
  }

  if (!mime && hasAllowedExt) {
    return null;
  }

  return "Chỉ hỗ trợ ảnh định dạng PNG, JPG, WebP, GIF hoặc BMP.";
}

/**
 * Kiểm tra magic bytes thật của file ảnh ở server để chặn file giả đuôi
 * hoặc file bị phần mềm DLP mã hóa nội dung.
 */
export function hasValidImageMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return true;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true;
  }

  // GIF: "GIF8"
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return true;
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }

  // BMP: "BM"
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return true;
  }

  return false;
}

/** Chuẩn hóa tên file gọn gàng gửi kèm sang ImgBB (không bắt buộc nhưng giúp URL đẹp). */
export function sanitizeUploadImageName(rawName: string): string {
  const withoutExt = rawName.replace(/\.[^.]+$/, "");
  const ascii = withoutExt
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/Đ/g, "D")
    .replace(/đ/g, "d")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return ascii || "san-pham";
}

interface ImgbbApiPayload {
  success?: boolean;
  data?: {
    url?: unknown;
    display_url?: unknown;
  };
  error?: {
    message?: unknown;
  };
}

/** Trích xuất Direct link ảnh từ phản hồi JSON của ImgBB Official API. */
export function extractImgbbDirectUrl(payload: unknown): {
  url?: string;
  error?: string;
} {
  if (!payload || typeof payload !== "object") {
    return { error: "Dịch vụ lưu ảnh trả về phản hồi không hợp lệ." };
  }

  const body = payload as ImgbbApiPayload;
  if (!body.success) {
    const detail =
      typeof body.error?.message === "string" && body.error.message.trim()
        ? body.error.message.trim()
        : null;
    return {
      error: detail
        ? `Không tải được ảnh lên ImgBB: ${detail}`
        : "Không tải được ảnh lên máy chủ ảnh. Hãy thử lại sau ít giây.",
    };
  }

  const candidate =
    typeof body.data?.url === "string" && body.data.url.trim()
      ? body.data.url.trim()
      : typeof body.data?.display_url === "string" && body.data.display_url.trim()
        ? body.data.display_url.trim()
        : "";

  if (!candidate) {
    return { error: "Máy chủ ảnh không trả về đường dẫn trực tiếp." };
  }

  const problem = imageUrlError(candidate);
  if (problem) {
    return { error: `Đường dẫn ảnh trả về không hợp lệ: ${problem}` };
  }

  return { url: candidate };
}
