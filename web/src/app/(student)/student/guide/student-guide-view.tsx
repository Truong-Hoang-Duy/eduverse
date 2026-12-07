"use client";

import {
  CloudUpload,
  Compass,
  GitBranch,
  Globe,
  ImagePlus,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

import { StudioFadeIn } from "@/components/motion/studio-motion";
import { ProductTutorialPlayer } from "@/components/product-tutorial-player";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Dán link YouTube đầy đủ (watch?v=... / youtu.be/... / shorts/...) hoặc ID thuần đều được.
const VIDEOS = {
  github: "https://www.youtube.com/watch?v=jVAeaIb-Kyg",
  drive: "https://www.youtube.com/watch?v=NWEu-bCUuLM",
  deploy: "https://www.youtube.com/watch?v=X6boIuWzBhg",
  images: "https://www.youtube.com/watch?v=LVoXkDeoso8",
};

function toVideoId(input: string): string {
  const raw = input.trim();
  if (!raw) return "";
  if (/^[\w-]{11}$/.test(raw)) return raw;
  const match = raw.match(
    /(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([\w-]{11})/
  );
  return match?.[1] ?? "";
}

const SECTIONS = [
  {
    key: "github" as const,
    step: "01",
    shortLabel: "GitHub",
    title: "Đưa mã nguồn lên GitHub",
    description:
      "Tạo repository và push code lên GitHub để lưu trữ và chia sẻ chuyên nghiệp.",
    icon: GitBranch,
    accent: "from-indigo-500 to-violet-600 shadow-indigo-500/25",
    pill: "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
    steps: [
      "Tạo tài khoản GitHub (miễn phí) và một repository mới.",
      "Cài Git, chạy git init trong thư mục dự án.",
      'git add . → git commit -m "first commit" → git push lên repo.',
      "Copy đường link repo dán vào ô 'Link GitHub' của sản phẩm.",
    ],
  },
  {
    key: "drive" as const,
    step: "02",
    shortLabel: "Google Drive",
    title: "Tải mã nguồn lên Google Drive",
    description:
      "Nén dự án thành file .zip và tải lên Drive để nộp bản sao an toàn.",
    icon: CloudUpload,
    accent: "from-emerald-500 to-teal-600 shadow-emerald-500/25",
    pill: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    steps: [
      "Nén thư mục dự án thành file .zip (bỏ qua node_modules).",
      "Tải file .zip lên Google Drive.",
      "Chuột phải → Chia sẻ → 'Bất kỳ ai có đường liên kết'.",
      "Copy link dán vào ô 'Link Google Drive'.",
    ],
  },
  {
    key: "deploy" as const,
    step: "03",
    shortLabel: "Deploy Demo",
    title: "Deploy demo miễn phí",
    description:
      "Đưa dự án lên mạng để mọi người trải nghiệm trực tiếp qua Vercel hoặc GitHub Pages.",
    icon: Globe,
    accent: "from-sky-500 to-blue-600 shadow-sky-500/25",
    pill: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    steps: [
      "Với web tĩnh: bật GitHub Pages trong Settings của repo.",
      "Với Next.js/React: đăng nhập Vercel bằng GitHub, import repo, bấm Deploy.",
      "Chờ deploy xong, lấy link dạng ...vercel.app hoặc ...github.io.",
      "Copy link dán vào ô 'Link demo'.",
    ],
  },
  {
    key: "images" as const,
    step: "04",
    shortLabel: "Ảnh sản phẩm",
    title: "Đăng ảnh sản phẩm",
    description:
      "Ảnh chụp màn hình đẹp giúp sản phẩm nổi bật trên trang tổng kết khóa học.",
    icon: ImagePlus,
    accent: "from-amber-400 to-orange-500 shadow-amber-500/25",
    pill: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    steps: [
      "Chụp màn hình sản phẩm đang chạy (phím PrtSc, hoặc Windows + Shift + S).",
      'Vào mục Sản phẩm → kéo đến khung "Ảnh sản phẩm (tối đa 6 ảnh)".',
      'Bấm "Chọn ảnh từ máy", kéo thả file ảnh vào khung, hoặc nhấn Ctrl+V để dán thẳng ảnh vừa chụp.',
      "Chờ 1–2 giây, ảnh sẽ tự động tải lên và hiện ngay ở khung xem trước bên dưới.",
      "Bấm vào ảnh để phóng to kiểm tra, hoặc bấm nút ✕ ở góc ảnh nếu muốn bỏ ảnh bị nhầm.",
      'Nếu đã có sẵn đường dẫn ảnh (.png / .jpg), có thể mở mục "Hoặc dán đường dẫn ảnh có sẵn" để dán vào.',
    ],
  },
];

/**
 * Trung tâm Hướng dẫn DÙNG CHUNG CHO MỌI LỚP:
 * - Tab mặc định "Video nhập sản phẩm": CỐ ĐỊNH vừa khít 100% khung hình bên dưới Header trên máy tính (KHÔNG scroll!).
 * - Tab "GitHub · Drive · Deploy": 4 hướng dẫn kỹ thuật chi tiết.
 */
export function StudentGuideView({
  initialTab = "video",
  productHref,
}: {
  initialTab?: "video" | "steps";
  productHref?: string;
}) {
  const [tab, setTab] = useState<"video" | "steps">(initialTab);

  const switcher = (
    <div
      role="tablist"
      aria-label="Chọn chế độ hướng dẫn"
      className="inline-flex shrink-0 gap-1 rounded-2xl border border-border/80 bg-muted/70 p-1 shadow-2xs dark:border-white/12"
    >
      <button
        type="button"
        role="tab"
        aria-selected={tab === "video"}
        onClick={() => setTab("video")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all sm:text-sm",
          tab === "video"
            ? "bg-card text-primary shadow-xs ring-1 ring-border/70 dark:text-indigo-200 dark:ring-white/12"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <PlayCircle className="size-3.5 shrink-0" />
        <span>Video nhập sản phẩm</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tab === "steps"}
        onClick={() => setTab("steps")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all sm:text-sm",
          tab === "steps"
            ? "bg-card text-primary shadow-xs ring-1 ring-border/70 dark:text-indigo-200 dark:ring-white/12"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Compass className="size-3.5 shrink-0" />
        <span>GitHub · Drive · Deploy</span>
      </button>
    </div>
  );

  // Chế độ Video: cố định gọn khít màn hình bên dưới Header trên desktop (KHÔNG sinh thanh cuộn ngoài!).
  if (tab === "video") {
    return (
      <div className="lg:fixed lg:inset-x-0 lg:top-[57px] lg:bottom-0 lg:z-30 lg:flex lg:flex-col lg:overflow-hidden lg:bg-background">
        <div
          aria-hidden
          className="studio-dot-grid pointer-events-none hidden lg:fixed lg:inset-x-0 lg:top-[57px] lg:block lg:h-[360px]"
        />
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-3 lg:h-full lg:px-6 lg:py-4">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/20 dark:bg-primary/20">
                <PlayCircle className="size-5" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-base font-bold tracking-tight sm:text-lg">
                    Video hướng dẫn nhập sản phẩm cuối khóa
                  </h1>
                  <span className="hidden rounded-full border border-primary/20 bg-primary/8 px-2 py-0.5 text-[11px] font-semibold text-primary sm:inline-flex">
                    Dùng chung mọi lớp
                  </span>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  7 bước chậm rãi từ A–Z · Bấm chọn bất kỳ bước nào bên phải để
                  tua nhanh khi quên (phím 1–7, Space)
                </p>
              </div>
            </div>

            {switcher}
          </div>

          <ProductTutorialPlayer
            mode="fixed"
            ctaHref={productHref}
            ctaLabel="Vào nhập sản phẩm"
          />
        </div>
      </div>
    );
  }

  // Chế độ Hướng dẫn kỹ thuật 4 bước (cuộn bình thường)
  return (
    <div className="space-y-6">
      <StudioFadeIn>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
              <Sparkles className="size-3" />
              <span>Lộ trình xuất bản sản phẩm · Dùng chung mọi lớp</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Hướng dẫn GitHub, Google Drive, Deploy &amp; Ảnh
            </h1>
            <p className="text-sm text-muted-foreground">
              4 kỹ năng cơ bản để chuẩn bị đầy đủ link mã nguồn, bản chạy thử và
              hình ảnh trước khi nộp sản phẩm
            </p>
          </div>

          {switcher}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            return (
              <a
                key={s.key}
                href={`#step-${s.key}`}
                className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary"
              >
                <span className="font-mono text-[11px] text-primary">
                  {s.step}
                </span>
                <Icon className="size-3.5 text-muted-foreground" />
                <span>{s.shortLabel}</span>
              </a>
            );
          })}
        </div>
      </StudioFadeIn>

      <div className="space-y-5">
        {SECTIONS.map((section, idx) => {
          const videoId = toVideoId(VIDEOS[section.key]);
          const Icon = section.icon;
          return (
            <StudioFadeIn key={section.key} delay={idx * 0.05}>
              <Card id={`step-${section.key}`} className="scroll-mt-24">
                <CardHeader className="flex flex-row items-start gap-3.5">
                  <span
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-sm",
                      section.accent
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold",
                          section.pill
                        )}
                      >
                        Bước {section.step}
                      </span>
                      <CardTitle className="text-base font-bold tracking-tight">
                        {section.title}
                      </CardTitle>
                    </div>
                    <CardDescription>{section.description}</CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="grid items-start gap-5 md:grid-cols-2">
                  <ol className="space-y-2.5">
                    {section.steps.map((step, stepIdx) => (
                      <li
                        key={step}
                        className="flex items-start gap-2.5 rounded-xl border border-border/60 bg-muted/35 px-3 py-2.5 text-sm leading-relaxed text-foreground/90"
                      >
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/12 font-mono text-[11px] font-bold text-primary">
                          {stepIdx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
                    <div className="flex items-center gap-1.5 border-b border-border/70 bg-muted/50 px-3 py-2">
                      <span className="size-2.5 rounded-full bg-rose-400/80" />
                      <span className="size-2.5 rounded-full bg-amber-400/80" />
                      <span className="size-2.5 rounded-full bg-emerald-400/80" />
                      <span className="ml-2 truncate font-mono text-[11px] text-muted-foreground">
                        Video hướng dẫn · {section.shortLabel}
                      </span>
                    </div>
                    <div className="aspect-video bg-muted/40">
                      {videoId ? (
                        <iframe
                          className="size-full"
                          src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                          title={section.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <div className="flex size-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                          <PlayCircle className="size-8 opacity-60" />
                          <span>Video hướng dẫn sẽ được thêm sau</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </StudioFadeIn>
          );
        })}
      </div>
    </div>
  );
}
