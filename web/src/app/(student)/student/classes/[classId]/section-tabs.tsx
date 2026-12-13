"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Gamepad2, LayoutGrid, Loader2, Rocket } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { StudentRoom3DPendingOverlay } from "@/components/classroom3d/room-3d-loading-screen";
import { NavLinkLabel } from "@/components/nav-link-label";
import {
  buildRoom3DLobbyAccessTopic,
  extractRoom3DAccessPayload,
  isRoom3DEnabledForClass,
} from "@/lib/classroom3d/room-access";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Cụm pill chuyển nhanh + Nút nổi bật "Phòng 3D" trong Hero lớp học của Học viên:
 * - Responsive chống cắt chữ / tràn mép `overflow-hidden` ở MỌI cỡ màn hình (320px → 4K).
 * - Nút "Phòng 3D" mang sắc Teal–Cyan đặc trưng đồng bộ với bên Giáo viên để nhìn thấy ngay.
 * - Tự kiểm tra tươi từ DB khi mount/chuyển tab/focus (vượt qua Client Router Cache 60s)
 *   VÀ lắng nghe Realtime `classroom3d_access:${classId}` để hiện/ẩn tức thì khi thầy bấm Mở/Tắt.
 */
export function StudentSectionTabs({
  classId,
  classCode,
  teacherId,
  room3DEnabled = true,
}: {
  classId: string;
  classCode?: string;
  teacherId?: string;
  room3DEnabled?: boolean;
}) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [openingRoom3D, setOpeningRoom3D] = useState(false);
  const [liveRoom3DEnabled, setLiveRoom3DEnabled] = useState(room3DEnabled);
  const base = `/student/classes/${classId}`;
  const room3DHref = `${base}/room-3d`;
  const isRoom3DActive =
    pathname === room3DHref || pathname.startsWith(`${room3DHref}/`);

  useEffect(() => {
    setLiveRoom3DEnabled(room3DEnabled);
  }, [room3DEnabled]);

  useEffect(() => {
    setOpeningRoom3D(false);
  }, [pathname]);

  const refreshLiveAccessFromDb = useCallback(async () => {
    if (!teacherId) return;
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("user_avatars")
        .select("config")
        .eq("user_id", teacherId)
        .maybeSingle();
      if (!error) {
        setLiveRoom3DEnabled(isRoom3DEnabledForClass(data?.config, classId));
      }
    } catch {
      // Giữ nguyên giá trị hiện có nếu mạng tạm gián đoạn.
    }
  }, [classId, teacherId]);

  useEffect(() => {
    void refreshLiveAccessFromDb();
  }, [pathname, refreshLiveAccessFromDb]);

  useEffect(() => {
    const handleFocus = () => {
      void refreshLiveAccessFromDb();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshLiveAccessFromDb();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    let cleanupChannel: (() => void) | undefined;
    try {
      const supabase = createClient();
      const channel = supabase
        .channel(buildRoom3DLobbyAccessTopic(classId))
        .on("broadcast", { event: "room_access" }, ({ payload }) => {
          const enabled = extractRoom3DAccessPayload(payload);
          if (enabled !== null) {
            setLiveRoom3DEnabled(enabled);
          }
        })
        .subscribe();

      cleanupChannel = () => {
        void supabase.removeChannel(channel);
      };
    } catch {
      // Bỏ qua nếu môi trường không hỗ trợ WebSocket.
    }

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      cleanupChannel?.();
    };
  }, [classId, refreshLiveAccessFromDb]);

  const productTabs = [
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

  const activeProductHref = productTabs.find(
    (t) => pathname === t.href || pathname.startsWith(`${t.href}/`)
  )?.href;

  return (
    <div
      role="navigation"
      aria-label="Mục sản phẩm và Phòng 3D"
      className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center"
    >
      <div className="grid w-full min-w-0 grid-cols-2 gap-1 rounded-2xl border border-border/80 bg-card/85 p-1 shadow-2xs backdrop-blur-xs dark:border-white/12 sm:inline-flex sm:w-auto">
        {productTabs.map((tab) => {
          const active = tab.href === activeProductHref;
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={true}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:flex-none sm:px-3 sm:text-sm",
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
              <span className="relative z-10 inline-flex min-w-0 items-center gap-1.5">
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

      {liveRoom3DEnabled && (
        <Link
          href={room3DHref}
          prefetch={true}
          onClick={() => {
            if (!isRoom3DActive) {
              setOpeningRoom3D(true);
            }
          }}
          aria-current={isRoom3DActive ? "page" : undefined}
          className={cn(
            "group relative inline-flex h-9 w-full shrink-0 items-center justify-center gap-2 rounded-2xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap text-white shadow-sm transition-all sm:w-auto sm:text-sm",
            isRoom3DActive
              ? "bg-gradient-to-r from-[#0F766E] to-[#0369A1] shadow-teal-500/30 ring-2 ring-teal-400/50"
              : "bg-gradient-to-r from-[#0D9488] to-[#0284C7] shadow-teal-500/25 hover:brightness-105 hover:shadow-md hover:shadow-teal-500/30 active:scale-[0.99]"
          )}
        >
          {openingRoom3D ? (
            <Loader2 className="size-4 shrink-0 animate-spin text-white" />
          ) : (
            <Gamepad2 className="size-4 shrink-0 text-white transition-transform duration-200 group-hover:scale-110" />
          )}
          <NavLinkLabel>
            {openingRoom3D ? "Đang tải Phòng 3D..." : "Phòng 3D"}
          </NavLinkLabel>
          {!openingRoom3D && (
            <span
              aria-hidden
              title="Phòng 3D đang mở"
              className="size-2 shrink-0 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.95)]"
            />
          )}
          <StudentRoom3DPendingOverlay
            clicked={openingRoom3D}
            classCode={classCode}
          />
        </Link>
      )}
    </div>
  );
}
