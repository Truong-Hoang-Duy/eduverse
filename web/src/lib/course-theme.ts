import { detectCourseDomainRank } from "@/lib/course-sort";

export type CourseTrackKey =
  | "scratch"
  | "game"
  | "app"
  | "web"
  | "cs"
  | "other";

export interface CourseTrackTheme {
  key: CourseTrackKey;
  label: string;
  tagline: string;
  /** Thanh màu nhấn mỏng trên đầu thẻ lớp */
  stripClass: string;
  /** Pill nhãn khóa học */
  badgeClass: string;
  /** Hộp icon theo môn học */
  iconBgClass: string;
  /** Nền chuyển sắc rất nhẹ cho hero của lớp */
  heroTintClass: string;
  /** Màu ánh sáng spotlight nhẹ khi rê chuột qua thẻ */
  spotlightColor: string;
}

const TRACK_THEMES: Record<CourseTrackKey, CourseTrackTheme> = {
  scratch: {
    key: "scratch",
    label: "Scratch",
    tagline: "Khơi nguồn tư duy logic & sáng tạo từng khối lệnh",
    stripClass: "bg-gradient-to-r from-amber-400 via-orange-500 to-rose-400",
    badgeClass:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-300",
    iconBgClass:
      "bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-amber-500/25",
    heroTintClass:
      "from-amber-500/12 via-orange-500/6 to-transparent dark:from-amber-400/15 dark:via-orange-500/8",
    spotlightColor: "rgba(245, 158, 11, 0.14)",
  },
  game: {
    key: "game",
    label: "Game",
    tagline: "Chế tạo thế giới trò chơi mang dấu ấn riêng",
    stripClass: "bg-gradient-to-r from-fuchsia-500 via-purple-500 to-indigo-500",
    badgeClass:
      "border-fuchsia-500/25 bg-fuchsia-500/10 text-fuchsia-700 dark:border-fuchsia-400/30 dark:bg-fuchsia-400/15 dark:text-fuchsia-300",
    iconBgClass:
      "bg-gradient-to-br from-fuchsia-500 to-purple-600 text-white shadow-sm shadow-fuchsia-500/25",
    heroTintClass:
      "from-fuchsia-500/12 via-purple-500/6 to-transparent dark:from-fuchsia-400/15 dark:via-purple-500/8",
    spotlightColor: "rgba(192, 38, 211, 0.13)",
  },
  app: {
    key: "app",
    label: "App · Python",
    tagline: "Xây dựng ứng dụng trực quan giải quyết bài toán thật",
    stripClass: "bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500",
    badgeClass:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-300",
    iconBgClass:
      "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/25",
    heroTintClass:
      "from-emerald-500/12 via-teal-500/6 to-transparent dark:from-emerald-400/15 dark:via-teal-500/8",
    spotlightColor: "rgba(16, 185, 129, 0.14)",
  },
  web: {
    key: "web",
    label: "Web",
    tagline: "Thiết kế giao diện & ứng dụng web sống động",
    stripClass: "bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500",
    badgeClass:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-300",
    iconBgClass:
      "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/25",
    heroTintClass:
      "from-sky-500/12 via-blue-500/6 to-transparent dark:from-sky-400/15 dark:via-blue-500/8",
    spotlightColor: "rgba(14, 165, 233, 0.14)",
  },
  cs: {
    key: "cs",
    label: "Computer Science",
    tagline: "Chinh phục thuật toán, dữ liệu và trí tuệ nhân tạo",
    stripClass: "bg-gradient-to-r from-[#6D5BFF] via-[#5346E3] to-violet-500",
    badgeClass:
      "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-400/15 dark:text-indigo-300",
    iconBgClass:
      "bg-gradient-to-br from-[#6D5BFF] to-[#4338CA] text-white shadow-sm shadow-indigo-500/30",
    heroTintClass:
      "from-indigo-500/12 via-violet-500/6 to-transparent dark:from-indigo-400/16 dark:via-violet-500/8",
    spotlightColor: "rgba(99, 102, 241, 0.15)",
  },
  other: {
    key: "other",
    label: "Lập trình",
    tagline: "Khám phá & kiến tạo sản phẩm công nghệ mỗi ngày",
    stripClass: "bg-gradient-to-r from-[#5346E3] via-violet-500 to-amber-400",
    badgeClass:
      "border-primary/25 bg-primary/10 text-primary dark:border-primary/35 dark:bg-primary/15",
    iconBgClass:
      "bg-gradient-to-br from-[#5346E3] to-violet-600 text-white shadow-sm shadow-primary/25",
    heroTintClass:
      "from-primary/12 via-violet-500/5 to-transparent dark:from-primary/16 dark:via-violet-500/8",
    spotlightColor: "rgba(83, 70, 227, 0.14)",
  },
};

const RANK_TO_KEY: CourseTrackKey[] = [
  "scratch",
  "game",
  "app",
  "web",
  "cs",
  "other",
];

/** Trả về bảng màu & nhãn nhận diện theo lộ trình môn học (khớp `course-sort.ts`). */
export function getCourseTrackTheme(
  code: string,
  name?: string | null
): CourseTrackTheme {
  const rank = detectCourseDomainRank(code, name);
  const key = RANK_TO_KEY[rank] ?? "other";
  return TRACK_THEMES[key];
}

export interface CodingQuote {
  text: string;
  tag: string;
}

const CODING_QUOTES: CodingQuote[] = [
  {
    text: "Mỗi dòng code hôm nay là một viên gạch cho sản phẩm khiến em tự hào ngày mai.",
    tag: "Cảm hứng hôm nay",
  },
  {
    text: "Bug không phải lỗi sai — đó là manh mối giúp em hiểu máy tính sâu hơn một bậc.",
    tag: "Tư duy lập trình",
  },
  {
    text: "Sản phẩm lớn nào cũng bắt đầu từ phiên bản đầu tiên thật gọn gàng và chạy được.",
    tag: "Mẹo làm đồ án",
  },
  {
    text: "Chia bài toán lớn thành từng bước nhỏ, mọi thử thách đều có lời giải rõ ràng.",
    tag: "Giải quyết vấn đề",
  },
  {
    text: "Xem sản phẩm của các bạn cùng lớp và góp ý chân thành giúp cả hai cùng tiến bộ nhanh hơn.",
    tag: "Tinh thần studio",
  },
  {
    text: "Gặp lỗi khó đừng vội bỏ qua — đọc kỹ thông báo lỗi, thử lại từng bước và hỏi thầy ngay khi cần.",
    tag: "Bí quyết debug",
  },
];

/**
 * Chọn 1 câu truyền cảm hứng lập trình ổn định theo ngày dương lịch (an toàn SSR, không lệch hydration).
 */
export function getDailyCodingQuote(date: Date = new Date()): CodingQuote {
  const daySeed =
    date.getUTCFullYear() * 372 +
    (date.getUTCMonth() + 1) * 31 +
    date.getUTCDate();
  return CODING_QUOTES[Math.abs(daySeed) % CODING_QUOTES.length];
}

/** Tính điểm hoàn thiện hồ sơ sản phẩm (0-100) thuần UI để khích lệ học viên — KHÔNG lưu DB. */
export function computeProjectReadiness(fields: {
  name: string;
  description: string;
  featuresText: string;
  imageCount: number;
  repoUrl: string;
  demoUrl: string;
}): {
  percent: number;
  completedCount: number;
  totalCount: number;
  items: { key: string; label: string; done: boolean }[];
} {
  const items = [
    { key: "name", label: "Tên sản phẩm", done: fields.name.trim().length >= 2 },
    {
      key: "description",
      label: "Mô tả ý tưởng",
      done: fields.description.trim().length >= 10,
    },
    {
      key: "features",
      label: "Các chức năng chính",
      done: fields.featuresText
        .split(/\r?\n/)
        .some((line) => line.trim().length > 0),
    },
    {
      key: "images",
      label: "Ảnh chụp màn hình",
      done: fields.imageCount > 0,
    },
    {
      key: "links",
      label: "Link mã nguồn hoặc Demo",
      done:
        fields.repoUrl.trim().length > 0 || fields.demoUrl.trim().length > 0,
    },
  ];
  const completedCount = items.filter((i) => i.done).length;
  const percent = Math.round((completedCount / items.length) * 100);
  return { percent, completedCount, totalCount: items.length, items };
}
