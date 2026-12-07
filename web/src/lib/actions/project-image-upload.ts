"use server";

import {
  extractImgbbDirectUrl,
  hasValidImageMagicBytes,
  sanitizeUploadImageName,
  validateProjectImageFile,
} from "@/lib/project-image-upload";
import { createClient } from "@/lib/supabase/server";

const IMGBB_UPLOAD_ENDPOINT = "https://api.imgbb.com/1/upload";
const UPLOAD_TIMEOUT_MS = 25_000;

export interface UploadProjectImageResult {
  url?: string;
  error?: string;
}

/**
 * Tải trực tiếp ảnh sản phẩm lên ImgBB Official API từ phía server (0đ/tháng,
 * không tốn Supabase Storage, không lộ IMGBB_API_KEY ra trình duyệt).
 * Không đặt `expiration` → ảnh được lưu vĩnh viễn và trả Direct link `https://i.ibb.co/...`.
 */
export async function uploadProjectImage(
  formData: FormData
): Promise<UploadProjectImageResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn. Hãy đăng nhập lại rồi thử tải ảnh." };
  }

  const apiKey = process.env.IMGBB_API_KEY?.trim();
  if (!apiKey) {
    return {
      error:
        "Chưa cấu hình khóa tải ảnh trực tiếp (IMGBB_API_KEY). Bạn vẫn có thể dán đường dẫn ảnh ở ô bên dưới.",
    };
  }

  const entry = formData.get("file");
  if (!(entry instanceof File)) {
    return { error: "Không tìm thấy tệp ảnh cần tải lên." };
  }

  const validationError = validateProjectImageFile({
    name: entry.name,
    type: entry.type,
    size: entry.size,
  });
  if (validationError) {
    return { error: validationError };
  }

  const arrayBuffer = await entry.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  if (!hasValidImageMagicBytes(bytes)) {
    return {
      error:
        "Tệp không phải ảnh hợp lệ hoặc đang bị mã hóa bảo mật. Hãy chụp màn hình lại rồi tải lên.",
    };
  }

  const base64Image = Buffer.from(bytes).toString("base64");
  const upstreamBody = new FormData();
  upstreamBody.append("image", base64Image);
  upstreamBody.append("name", sanitizeUploadImageName(entry.name));

  try {
    const response = await fetch(
      `${IMGBB_UPLOAD_ENDPOINT}?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: upstreamBody,
        signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
      }
    );

    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const parsed = extractImgbbDirectUrl(payload);
      return {
        error:
          parsed.error ??
          `Máy chủ ảnh phản hồi lỗi (${response.status}). Hãy thử lại sau ít giây.`,
      };
    }

    return extractImgbbDirectUrl(payload);
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      return { error: "Tải ảnh quá lâu (quá thời gian chờ). Hãy kiểm tra mạng và thử lại." };
    }
    return { error: "Không kết nối được dịch vụ lưu ảnh. Hãy thử lại sau ít giây." };
  }
}
