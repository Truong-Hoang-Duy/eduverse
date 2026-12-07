import type { ReactNode } from "react";

import { AppFooter } from "@/components/app-footer";
import { AppNav } from "@/components/app-nav";
import { ScrollToTop } from "@/components/scroll-to-top";
import type { Profile } from "@/lib/types";

/** Khung chung mọi trang đã đăng nhập: nền studio lưới chấm + ánh sáng nhẹ + nav + nội dung + footer. */
export function AppShell({
  profile,
  studentClassIds = [],
  children,
}: {
  profile: Profile;
  studentClassIds?: string[];
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-background">
      {/* Nền studio: lưới chấm siêu mảnh + 2 dải ánh sáng Indigo/Gold mờ góc màn hình */}
      <div
        aria-hidden
        className="studio-dot-grid pointer-events-none fixed inset-x-0 top-0 h-[440px]"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed -top-32 -left-24 size-[38rem] rounded-full bg-[#6D5BFF]/8 blur-[120px] dark:bg-[#6D5BFF]/14"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed top-24 -right-32 size-[32rem] rounded-full bg-amber-400/6 blur-[120px] dark:bg-violet-500/10"
      />

      <div className="relative z-10 flex min-h-screen w-full flex-col">
        <AppNav profile={profile} studentClassIds={studentClassIds} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-12 sm:px-6">
          {children}
        </main>
        <AppFooter />
      </div>
      <ScrollToTop />
    </div>
  );
}
