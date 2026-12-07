import Link from "next/link";

import { BrandMark, BrandWordmark } from "@/components/brand-mark";
import {
  NavLinks,
  StudentHeaderNavLinks,
  type NavLink,
} from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import { isAdminUsername } from "@/lib/admin-access";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

const TEACHER_LINKS: NavLink[] = [
  { href: "/teacher", label: "Lớp học", icon: "classes" },
  { href: "/teacher/assignments", label: "Chấm bài", icon: "grading" },
  { href: "/teacher/gallery", label: "Sản phẩm", icon: "gallery" },
];

// Chỉ hiện cho username khai trong ADMIN_USERNAMES. Ẩn link chỉ là cho gọn nav
// — chặn thật nằm ở `requireAdmin()` trong chính trang đó.
const ADMIN_LINK: NavLink = {
  href: "/teacher/admin",
  label: "Vận hành",
  icon: "admin",
};

// Sổ tay Code đặt ở cuối thanh tab của giáo viên.
const SNIPPETS_LINK: NavLink = {
  href: "/teacher/snippets",
  label: "Sổ tay Code",
  icon: "snippets",
};

export function AppNav({
  profile,
  studentClassIds = [],
}: {
  profile: Profile;
  /** Danh sách ID lớp thật của học viên (sắp mới nhất lên đầu) để Header tự chọn đúng lớp. */
  studentClassIds?: string[];
}) {
  const isTeacher = profile.role === "teacher";
  const teacherLinks = isTeacher
    ? isAdminUsername(profile.username)
      ? [...TEACHER_LINKS, ADMIN_LINK, SNIPPETS_LINK]
      : [...TEACHER_LINKS, SNIPPETS_LINK]
    : [];

  // Cả giáo viên lẫn học viên đều có 3–6 tab tiếng Việt → cho nav xuống hàng riêng
  // trên màn hình nhỏ để không chèn ép logo và nút tài khoản.
  const stackOnMobile = !isTeacher || teacherLinks.length > 2;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/90 bg-card/96 shadow-[0_4px_20px_-8px_rgba(15,23,42,0.12)] backdrop-blur-md transition-colors dark:border-white/12 dark:bg-card/95 dark:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.55)]">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-2 gap-y-2 px-4 py-2.5 sm:flex-nowrap sm:gap-4 sm:px-6">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-xl py-0.5 transition-opacity hover:opacity-95"
        >
          <BrandMark className="transition-transform duration-200 group-hover:scale-105" />
          {/* Ẩn chữ trên điện thoại để nav không tràn — logo là đủ nhận diện. */}
          <BrandWordmark className="hidden text-base sm:inline" />
        </Link>

        <div
          className={cn(
            "min-w-0 sm:order-2 sm:w-auto sm:flex-1 sm:pl-2",
            stackOnMobile ? "order-3 w-full" : "order-2 flex-1"
          )}
        >
          {isTeacher ? (
            <NavLinks links={teacherLinks} />
          ) : (
            <StudentHeaderNavLinks enrolledClassIds={studentClassIds} />
          )}
        </div>

        <div
          className={cn(
            "flex shrink-0 items-center gap-1.5 sm:order-3 sm:ml-0",
            stackOnMobile ? "order-2 ml-auto" : "order-3"
          )}
        >
          <ThemeToggle />
          <UserMenu profile={profile} />
        </div>
      </div>
    </header>
  );
}
