"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Gamepad2, LayoutGrid, Loader2, Rocket } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { StudentRoom3DPendingOverlay } from "@/components/classroom3d/room-3d-loading-screen";
import { NavLinkLabel } from "@/components/nav-link-label";
import { cn } from "@/lib/utils";

/**
 * Cụm pill chuyển nhanh đặt gọn ngay góc phải Hero lớp học:
 * Sản phẩm của tôi ↔ Sản phẩm của lớp (↔ Phòng 3D khi thầy đang mở cho lớp!).
 */
export function StudentSectionTabs({
  classId,
  room3DEnabled = true,
}: {
  classId: string;
  room3DEnabled?: boolean;
}) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [openingRoom3D, setOpeningRoom3D] = useState(false);
  const base = `/student/classes/${classId}`;

  useEffect(() => {
    setOpeningRoom3D(false);
  }, [pathname]);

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
    ...(room3DEnabled
      ? [
          {
            href: `${base}/room-3d`,
            label: "Phòng 3D",
            icon: Gamepad2,
          },
        ]
      : []),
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
        const isRoom3D = tab.href.endsWith("/room-3d");
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch={true}
            onClick={() => {
              if (isRoom3D && !active) {
                setOpeningRoom3D(true);
              }
            }}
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
              {isRoom3D && openingRoom3D ? (
                <Loader2 className="size-3.5 shrink-0 animate-spin text-teal-500" />
              ) : (
                <Icon
                  className={cn(
                    "size-3.5 shrink-0",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                />
              )}
              <NavLinkLabel>
                {isRoom3D && openingRoom3D ? "Đang tải Phòng 3D..." : tab.label}
              </NavLinkLabel>
              {isRoom3D && (
                <StudentRoom3DPendingOverlay clicked={openingRoom3D} />
              )}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
