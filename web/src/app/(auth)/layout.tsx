import { Code2, Rocket, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { BrandMark, BrandWordmark } from "@/components/brand-mark";
import { StudioFadeIn } from "@/components/motion/studio-motion";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-screen w-full grid-cols-1 bg-background lg:grid-cols-[1.18fr_1fr]">
      {/* Cột trái: Tràn toàn màn hình (full-bleed) tranh minh họa 3D CodeLuma */}
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#15104C] text-white lg:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/auth-studio-hero.jpg"
          alt="Không gian sáng tạo lập trình CodeLuma"
          className="absolute inset-0 size-full object-cover object-center"
        />
        {/* Phủ gradient tinh tế ở đầu và chân để chữ đạt độ tương phản tuyệt đối */}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-[#0F0B3B]/80 via-transparent 42% to-[#0B082B]/92"
        />
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-black/15 to-transparent"
        />

        {/* Đầu cột trái: Logo CodeLuma + nhãn Coding Studio */}
        <StudioFadeIn className="relative z-10 flex items-center justify-between px-10 pt-9">
          <div className="flex items-center gap-3">
            <BrandMark className="size-11 shadow-lg shadow-black/30 ring-1 ring-white/25" />
            <div className="leading-tight">
              <p className="text-xl font-bold tracking-tight text-white">
                Code<span className="text-amber-300">Luma</span>
              </p>
              <p className="text-xs text-indigo-200/90">
                Lớp học lập trình của bạn
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-amber-200 backdrop-blur-md">
            <Sparkles className="size-3.5" />
            Coding Studio
          </span>
        </StudioFadeIn>

        {/* Chân cột trái: Thông điệp truyền cảm hứng */}
        <StudioFadeIn delay={0.08} className="relative z-10 px-10 pb-10">
          <div className="max-w-xl rounded-2xl border border-white/15 bg-[#0F0B36]/65 p-6 shadow-2xl backdrop-blur-md">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Biến ý tưởng thành sản phẩm thật
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-indigo-100/85">
              Nơi học viên lưu giữ đồ án cuối khóa, khám phá sản phẩm của bạn
              cùng lớp và tra cứu sổ tay code mỗi buổi học.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white">
                <Code2 className="size-3.5 text-sky-300" />
                Scratch · Game · Web · Python
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white">
                <Rocket className="size-3.5 text-amber-300" />
                Trưng bày SPCK
              </span>
            </div>
          </div>
        </StudioFadeIn>
      </section>

      {/* Cột phải: Full-height studio login panel */}
      <section className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-background">
        {/* Nền lưới chấm tinh tế + ánh sáng góc rất nhẹ */}
        <div
          aria-hidden
          className="studio-dot-grid pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-28 -right-28 size-96 rounded-full bg-[#6D5BFF]/10 blur-[110px] dark:bg-[#6D5BFF]/16"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-24 size-80 rounded-full bg-amber-400/8 blur-[110px] dark:bg-violet-500/12"
        />

        {/* Banner đầu gọn đẹp cho màn mobile / tablet */}
        <div className="relative overflow-hidden bg-[#15104C] text-white lg:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/auth-studio-hero.jpg"
            alt=""
            aria-hidden
            className="absolute inset-0 size-full object-cover object-center opacity-85"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-b from-[#0F0B3B]/75 via-[#15104C]/55 to-[#0B082B]/90"
          />
          <div className="relative z-10 flex items-center justify-between px-5 py-5">
            <div className="flex items-center gap-2.5">
              <BrandMark className="size-9 ring-1 ring-white/25" />
              <div className="leading-tight">
                <p className="text-lg font-bold tracking-tight text-white">
                  Code<span className="text-amber-300">Luma</span>
                </p>
                <p className="text-[11px] text-indigo-200/90">
                  Lớp học lập trình của bạn
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/10 p-0.5 backdrop-blur-md [&_button]:text-white [&_button:hover]:bg-white/15">
              <ThemeToggle />
            </div>
          </div>
          <div className="relative z-10 px-5 pb-6">
            <p className="text-base font-bold tracking-tight">
              Biến ý tưởng thành sản phẩm thật
            </p>
            <p className="mt-1 text-xs text-indigo-100/85">
              Không gian đồ án cuối khóa &amp; sổ tay code của lớp học
            </p>
          </div>
        </div>

        {/* Thanh đầu cột phải trên desktop: nút sáng/tối */}
        <div className="relative z-10 hidden items-center justify-end px-8 pt-6 lg:flex">
          <div className="glass-panel rounded-xl p-0.5">
            <ThemeToggle />
          </div>
        </div>

        {/* Giữa cột phải: Form đăng nhập căn giữa thoáng mắt */}
        <div className="relative z-10 flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
          <StudioFadeIn delay={0.06} className="w-full max-w-[420px]">
            {children}
          </StudioFadeIn>
        </div>

        {/* Chân cột phải */}
        <footer className="relative z-10 flex items-center justify-between border-t border-border/50 px-6 py-4 text-xs text-muted-foreground sm:px-8">
          <span className="inline-flex items-center gap-1.5">
            <BrandMark className="size-4 shadow-none" />
            <BrandWordmark className="text-xs" />
          </span>
          <span>© {new Date().getFullYear()} Coding Studio</span>
        </footer>
      </section>
    </main>
  );
}
