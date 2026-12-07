export interface TutorialChapter {
  index: number;
  code: string;
  title: string;
  subtitle: string;
  startSeconds: number;
  endSeconds: number;
}

export const PRODUCT_TUTORIAL_TITLE =
  "Hướng dẫn nhập sản phẩm cuối khóa trên CodeLuma";
export const PRODUCT_TUTORIAL_VIDEO_URL = "/videos/huong-dan-nhap-san-pham.mp4";
export const PRODUCT_TUTORIAL_POSTER_URL =
  "/videos/huong-dan-nhap-san-pham-poster.jpg";
export const PRODUCT_TUTORIAL_VTT_URL = "/videos/huong-dan-nhap-san-pham.vtt";
export const PRODUCT_TUTORIAL_DURATION_SECONDS = 314.27;

export const PRODUCT_TUTORIAL_CHAPTERS: readonly TutorialChapter[] = [
  {
    index: 1,
    code: "01",
    title: "Thư mục Google Drive nộp bài",
    subtitle:
      "Bật quyền chia sẻ và dán một đường dẫn dùng chung cho mọi lớp",
    startSeconds: 10.86,
    endSeconds: 47.33,
  },
  {
    index: 2,
    code: "02",
    title: "Xem Bài mẫu & Thanh độ hoàn thiện",
    subtitle: "Tham khảo cấu trúc chuẩn và theo dõi 5 mục để đạt 100%",
    startSeconds: 47.33,
    endSeconds: 92.36,
  },
  {
    index: 3,
    code: "03",
    title: "Nhập Tên dự án & Mô tả dự án",
    subtitle: "Đặt tên ngắn gọn, giới thiệu rõ ý tưởng và mục tiêu sản phẩm",
    startSeconds: 92.36,
    endSeconds: 125.04,
  },
  {
    index: 4,
    code: "04",
    title: "Liệt kê Các chức năng chính",
    subtitle: "Gõ mỗi dòng một chức năng cho gọn gàng và dễ theo dõi",
    startSeconds: 125.04,
    endSeconds: 152.52,
  },
  {
    index: 5,
    code: "05",
    title: "Thêm Ảnh sản phẩm (tối đa 6 ảnh)",
    subtitle:
      "Bấm chọn ảnh từ máy, kéo thả hoặc nhấn Ctrl+V dán thẳng ảnh chụp màn hình",
    startSeconds: 152.52,
    endSeconds: 205.46,
  },
  {
    index: 6,
    code: "06",
    title: "Nhập Link GitHub, Demo & Canvas",
    subtitle: "Dán đầy đủ đường dẫn bắt đầu bằng https:// để đạt 100%",
    startSeconds: 205.46,
    endSeconds: 238.04,
  },
  {
    index: 7,
    code: "07",
    title: "Lưu sản phẩm & Kiểm tra hiển thị",
    subtitle: "Bấm Lưu sản phẩm và mở tab Sản phẩm của lớp để xem kết quả",
    startSeconds: 238.04,
    endSeconds: 293.05,
  },
] as const;

export const TUTORIAL_PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;

/** Định dạng giây thành chuỗi mm:ss gọn gàng cho thanh chương video. */
export function formatTutorialTimestamp(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/** Xác định chương đang phát theo mốc thời gian hiện tại (null nếu đang ở phần mở đầu/tổng kết). */
export function findActiveTutorialChapter(
  currentSeconds: number
): TutorialChapter | null {
  if (!Number.isFinite(currentSeconds) || currentSeconds < 0) return null;
  return (
    PRODUCT_TUTORIAL_CHAPTERS.find(
      (ch) =>
        currentSeconds >= ch.startSeconds && currentSeconds < ch.endSeconds
    ) ?? null
  );
}
