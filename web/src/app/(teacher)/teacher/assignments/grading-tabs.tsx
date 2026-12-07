"use client";

import { motion, useReducedMotion } from "framer-motion";
import { FileCheck2, FolderKanban, MessageCircleQuestion } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { NavLinkLabel } from "@/components/nav-link-label";
import { cn } from "@/lib/utils";

const TABS = [
  {
    href: "/teacher/assignments",
    label: "Bài tập hàng ngày",
    exact: true,
    icon: FileCheck2,
  },
  {
    href: "/teacher/assignments/project",
    label: "Sản phẩm cuối khóa",
    icon: FolderKanban,
  },
  {
    href: "/teacher/assignments/help",
    label: "Hỏi bài",
    icon: MessageCircleQuestion,
  },
];

/** Ba công cụ nằm chung nav "Chấm bài" — pill trượt mượt, URL chia sẻ được. */
export function GradingTabs() {
  const pathname = usePathname();
  const reduced = useReducedMotion();

  // "Bài tập hàng ngày" phải `exact`, không thì nó sáng cả khi ở trang con.
  const activeHref = TABS.filter((t) =>
    t.exact ? pathname === t.href : pathname.startsWith(t.href)
  ).sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="flex gap-1 overflow-x-auto rounded-2xl border border-border/80 bg-muted/70 p-1.5 shadow-2xs [scrollbar-width:none] dark:border-white/10 [&::-webkit-scrollbar]:hidden">
      {TABS.map((tab) => {
        const active = tab.href === activeHref;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch={true}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-center text-sm font-medium whitespace-nowrap transition-colors",
              active
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active &&
              (reduced ? (
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-xl bg-card shadow-xs ring-1 ring-border/70 dark:ring-white/10"
                />
              ) : (
                <motion.span
                  layoutId="teacher-grading-tabs-pill"
                  aria-hidden
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-card shadow-xs ring-1 ring-border/70 dark:ring-white/10"
                />
              ))}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <Icon
                className={cn(
                  "size-4 shrink-0",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              />
              <NavLinkLabel>{tab.label}</NavLinkLabel>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
