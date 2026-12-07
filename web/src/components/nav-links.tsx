"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  ClipboardCheck,
  Code2,
  Compass,
  LayoutGrid,
  PlayCircle,
  Rocket,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { NavLinkLabel } from "@/components/nav-link-label";
import {
  buildStudentNavLinks,
  extractStudentClassIdFromPath,
  resolveActiveNavHref,
  resolveStudentActiveClassId,
} from "@/lib/student-nav";
import { cn } from "@/lib/utils";

const LAST_STUDENT_CLASS_STORAGE_KEY = "codeluma_last_student_class_id";

export type NavIconKey =
  | "classes"
  | "grading"
  | "gallery"
  | "snippets"
  | "admin"
  | "rocket"
  | "video"
  | "guide";

export interface NavLink {
  href: string;
  label: string;
  icon?: NavIconKey;
  /** Chỉ sáng khi URL trùng khít, không tính trang con. */
  exact?: boolean;
  /** Các tiền tố URL bổ sung cùng làm sáng tab này (khi gộp nhóm trang con). */
  matchPrefixes?: string[];
}

function NavIcon({ icon }: { icon?: NavIconKey }) {
  switch (icon) {
    case "classes":
      return <BookOpen className="size-3.5 shrink-0" />;
    case "grading":
      return <ClipboardCheck className="size-3.5 shrink-0" />;
    case "gallery":
      return <LayoutGrid className="size-3.5 shrink-0" />;
    case "snippets":
      return <Code2 className="size-3.5 shrink-0" />;
    case "admin":
      return <Wrench className="size-3.5 shrink-0" />;
    case "rocket":
      return <Rocket className="size-3.5 shrink-0" />;
    case "video":
      return <PlayCircle className="size-3.5 shrink-0" />;
    case "guide":
      return <Compass className="size-3.5 shrink-0" />;
    default:
      return null;
  }
}

export function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();

  // Link khớp dài nhất thắng (VD /teacher/settings không làm sáng cả /teacher).
  const activeHref = resolveActiveNavHref(links, pathname);

  return (
    <nav className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {links.map((link) => {
        const active = link.href === activeHref;
        return (
          <Link
            key={link.href}
            href={link.href}
            prefetch={true}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors sm:px-3",
              active
                ? "text-primary dark:text-indigo-200"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            )}
          >
            {active &&
              (reduced ? (
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-xl bg-primary/12 ring-1 ring-primary/20 dark:bg-primary/22 dark:ring-primary/35"
                />
              ) : (
                <motion.span
                  layoutId="app-nav-active-pill"
                  aria-hidden
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-primary/12 ring-1 ring-primary/20 dark:bg-primary/22 dark:ring-primary/35"
                />
              ))}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <NavIcon icon={link.icon} />
              <NavLinkLabel>{link.label}</NavLinkLabel>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Thanh điều hướng Header 3 tab cho học viên: tự bám theo `classId` đang mở trên URL
 * và luôn đối chiếu với danh sách `enrolledClassIds` thật từ server để không bao giờ
 * trỏ nhầm vào lớp cũ sau khi giáo viên chuyển học viên sang lớp mới.
 */
export function StudentHeaderNavLinks({
  enrolledClassIds,
}: {
  enrolledClassIds: string[];
}) {
  const pathname = usePathname();
  const pathClassId = extractStudentClassIdFromPath(pathname);
  const [rememberedClassId, setRememberedClassId] = useState<string | null>(
    null
  );

  useEffect(() => {
    try {
      const valid = new Set(enrolledClassIds);
      if (pathClassId && valid.has(pathClassId)) {
        window.sessionStorage.setItem(
          LAST_STUDENT_CLASS_STORAGE_KEY,
          pathClassId
        );
        setRememberedClassId(pathClassId);
      } else {
        const stored = window.sessionStorage.getItem(
          LAST_STUDENT_CLASS_STORAGE_KEY
        );
        if (stored && valid.has(stored)) {
          setRememberedClassId(stored);
        } else {
          window.sessionStorage.removeItem(LAST_STUDENT_CLASS_STORAGE_KEY);
          setRememberedClassId(null);
        }
      }
    } catch {
      // Bỏ qua khi trình duyệt chặn sessionStorage.
    }
  }, [pathClassId, enrolledClassIds]);

  const activeClassId = resolveStudentActiveClassId({
    pathClassId,
    rememberedClassId,
    enrolledClassIds,
  });
  const links = buildStudentNavLinks(activeClassId);

  return <NavLinks links={links} />;
}
