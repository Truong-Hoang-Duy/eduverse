"use client";

import { motion, useReducedMotion } from "framer-motion";
import { LayoutGrid, Rocket } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { NavLinkLabel } from "@/components/nav-link-label";
import { cn } from "@/lib/utils";

/**
 * Cặp 2 pill chuyển nhanh đặt gọn ngay góc phải Hero lớp học cho mục "Sản phẩm":
 * Sản phẩm của tôi ↔ Sản phẩm của lớp.
 */
export function StudentSectionTabs({ classId }: { classId: string }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const base = `/student/classes/${classId}`;

  const tabs = [
    {
      href: `${base}/projects`,
      label: "Sản phẩm của tôi",
      icon: Rocket,
    },
    {
      href: `${base}/gallery`,
      label: "Sản phẩm của lớp",
      icon: LayoutGrid,
    },
  ];

  const activeHref = tabs.find(
    (t) => pathname === t.href || pathname.startsWith(`${t.href}/`)
  )?.href;

  return (
    <div
      role="navigation"
      aria-label="Mục sản phẩm"
      className="inline-flex w-full shrink-0 gap-1 rounded-2xl border border-border/80 bg-card/85 p-1 shadow-2xs backdrop-blur-xs dark:border-white/12 sm:w-auto"
    >
      {tabs.map((tab) => {
        const active = tab.href === activeHref;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch={true}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:flex-none sm:text-sm",
              active
                ? "text-primary dark:text-indigo-200"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active &&
              (reduced ? (
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-xl bg-primary/12 ring-1 ring-primary/25 dark:bg-primary/24 dark:ring-primary/35"
                />
              ) : (
                <motion.span
                  layoutId="student-project-subtab-pill"
                  aria-hidden
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-primary/12 ring-1 ring-primary/25 dark:bg-primary/24 dark:ring-primary/35"
                />
              ))}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <Icon
                className={cn(
                  "size-3.5 shrink-0",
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
