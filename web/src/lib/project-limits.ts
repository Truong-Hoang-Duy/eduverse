/**
 * Nguồn duy nhất cho giới hạn nhập liệu sản phẩm cuối khóa.
 *
 * Dùng ở 3 nơi và phải KHỚP cả 3: client (chặn UX), Server Action (thông báo lỗi
 * tử tế), và **CHECK constraint ở DB** (migrations `20260731020000` &
 * `20261206000000` — thẩm quyền THẬT, vì RLS cho học viên ghi thẳng dòng của mình
 * qua API, bỏ qua action). Sửa số ở đây thì phải tạo migration đổi constraint theo.
 */
export const PROJECT_NAME_MAX = 100;
export const PROJECT_TEXT_MAX = 1000;
export const PROJECT_FEATURES_MAX = 30;
export const PROJECT_FEATURE_MAX = 5000;
export const PROJECT_FEATURES_TOTAL_MAX = 5000;

/** Bình luận sản phẩm — trước 2026-07-30 KHÔNG có giới hạn nào ở đâu cả. */
export const PROJECT_COMMENT_MAX = 2000;

/**
 * Ảnh sản phẩm — LINK NGOÀI do học viên dán (không dùng Storage). Khớp CHECK
 * `projects_image_urls_within_limits` (mig `20260829000000`); độ dài mỗi link
 * nằm ở `IMAGE_URL_MAX` trong `lib/image-url.ts`.
 */
export const PROJECT_IMAGES_MAX = 6;

/** Tách nội dung textarea nhiều dòng thành mảng chức năng (bỏ dòng trống và dấu đầu dòng). */
export function parseProjectFeatures(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);
}

/** Kiểm tra danh sách chức năng theo đúng giới hạn đã chốt (khớp CHECK constraint DB). */
export function validateProjectFeatures(features: string[]): string | null {
  if (features.length > PROJECT_FEATURES_MAX) {
    return `Tối đa ${PROJECT_FEATURES_MAX} dòng chức năng.`;
  }
  if (features.some((f) => f.length > PROJECT_FEATURE_MAX)) {
    return `Mỗi chức năng tối đa ${PROJECT_FEATURE_MAX} ký tự.`;
  }
  const totalLength = features.reduce((sum, f) => sum + f.length, 0);
  if (totalLength > PROJECT_FEATURES_TOTAL_MAX) {
    return `Tổng nội dung các chức năng tối đa ${PROJECT_FEATURES_TOTAL_MAX} ký tự.`;
  }
  return null;
}
