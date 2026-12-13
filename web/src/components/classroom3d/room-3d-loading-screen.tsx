"use client";

import {
  Car,
  Compass,
  Gamepad2,
  Loader2,
  Lock,
  Power,
  Sparkles,
  Unlock,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import {
  setAllClassesRoom3DEnabledAction,
  setClassRoom3DEnabledAction,
} from "@/lib/actions/classroom3d";
import { broadcastRoom3DAccessSignal } from "@/lib/classroom3d/transport";

const LOADING_STEPS = [
  "Đang kết nối dữ liệu lớp học & danh sách thành viên...",
  "Đang dựng Thành phố Học viện 3D & 6 Khu phố liên hoàn...",
  "Đang nạp bàn máy tính VS Code, Phòng Game, Sân bóng & Hồ bơi...",
  "Đang khởi tạo ánh sáng bầu trời & nhân vật 3D của bạn...",
];

/**
 * Màn hình thông báo tải Thành phố 3D toàn màn hình (0 import Three.js — nhẹ < 2 KB,
 * dùng chung cho khoảnh khắc vừa bấm nút "Phòng 3D", route `loading.tsx`, `next/dynamic`
 * và giai đoạn biên dịch WebGL Canvas đầu tiên để không bao giờ bị đơ hay chớp đen!).
 */
export function Room3DLoadingScreen({
  classCode,
  stageLabel,
}: {
  classCode?: string;
  stageLabel?: string;
}) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 1100);
    return () => window.clearInterval(timer);
  }, []);

  const activeMessage = stageLabel ?? LOADING_STEPS[stepIdx];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-b from-[#0C2233] via-[#0F2C40] to-[#091A26] p-6 text-white select-none"
    >
      {/* Quầng sáng nền dịu mắt */}
      <div className="pointer-events-none absolute size-80 rounded-full bg-teal-500/15 blur-3xl" />

      <div className="relative flex max-w-md flex-col items-center text-center">
        {/* Biểu tượng 3D kèm vòng xoay loading rõ ràng */}
        <div className="relative mb-5 flex size-20 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-3xl bg-teal-400/20" />
          <span className="absolute -inset-1.5 animate-spin rounded-full border-2 border-teal-400/25 border-t-teal-300" />
          <div className="relative flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 shadow-xl shadow-teal-500/30">
            <Gamepad2 className="size-8 text-white" />
          </div>
        </div>

        {classCode && (
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-teal-300/30 bg-teal-500/15 px-3 py-0.5 text-xs font-bold text-teal-200">
            <Sparkles className="size-3" />
            Lớp {classCode}
          </span>
        )}

        <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">
          Đang tải Thành phố 3D CodeLuma...
        </h2>

        <p className="mt-2 flex items-center justify-center gap-2 text-xs font-medium text-teal-200/90 sm:text-sm">
          <Loader2 className="size-4 shrink-0 animate-spin text-teal-300" />
          <span>{activeMessage}</span>
        </p>

        {/* Thanh tiến trình chuyển động mượt báo hiệu hệ thống đang tải */}
        <div className="mt-5 h-2 w-64 overflow-hidden rounded-full bg-white/10 sm:w-72">
          <div
            style={{ width: `${Math.min(92, 28 + stepIdx * 22)}%` }}
            className="h-full rounded-full bg-gradient-to-r from-teal-400 via-cyan-300 to-emerald-400 transition-all duration-700 ease-out"
          />
        </div>

        {/* Thẻ mẹo điều khiển nhanh trong lúc chờ 1–2 giây */}
        <div className="mt-6 grid w-full grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-left text-[11px] text-slate-300 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-teal-200">
              WASD
            </span>
            <span>Di chuyển / Click đất</span>
          </div>
          <div className="flex items-center gap-2">
            <Car className="size-3.5 shrink-0 text-amber-300" />
            <span>
              Phím <strong className="text-amber-200">V</strong> lái xe thể thao
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
              Phím E
            </span>
            <span>Ngồi ghế / Mở game</span>
          </div>
          <div className="flex items-center gap-2">
            <Compass className="size-3.5 shrink-0 text-cyan-300" />
            <span>
              Phím <strong className="text-cyan-200">M</strong> mở bản đồ GPS
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Nội dung bên trong `<Link>` đọc `useLinkStatus()` để bật ngay màn hình chờ khi đang chuyển route. */
function Room3DLinkInner({
  clicked,
  classCode,
  variant,
}: {
  clicked: boolean;
  classCode?: string;
  variant: "teacher-button" | "student-overlay-only";
}) {
  const { pending } = useLinkStatus();
  const isLoading = clicked || pending;

  const portalOverlay =
    isLoading && typeof document !== "undefined"
      ? createPortal(
          <Room3DLoadingScreen classCode={classCode} />,
          document.body
        )
      : null;

  if (variant === "student-overlay-only") {
    return portalOverlay;
  }

  return (
    <>
      {isLoading ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Gamepad2 className="size-3.5" />
      )}
      <span>{isLoading ? "Đang tải Phòng 3D..." : "Phòng 3D"}</span>
      {portalOverlay}
    </>
  );
}

/**
 * Cụm nút "Phòng 3D" + Công tắc "Bật / Tắt Phòng 3D cho Học sinh" trên trang Chi tiết Lớp của Giáo viên:
 * - Bấm "Phòng 3D": giáo viên luôn vào được để kiểm tra/chuẩn bị.
 * - Bấm công tắc bên cạnh: tắt ngay Phòng 3D với học sinh (ẩn tab Phòng 3D bên HS + khóa tức thì các em đang ở trong phòng 3D!).
 */
export function TeacherRoom3DButton({
  href,
  classCode,
  classId,
  initialEnabledForStudents = true,
}: {
  href: string;
  classCode: string;
  classId?: string;
  initialEnabledForStudents?: boolean;
}) {
  const [clicked, setClicked] = useState(false);
  const [enabledForStudents, setEnabledForStudents] = useState(
    initialEnabledForStudents
  );
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setEnabledForStudents(initialEnabledForStudents);
  }, [initialEnabledForStudents]);

  const handleToggleAccess = () => {
    if (!classId || isPending) return;
    const next = !enabledForStudents;
    setEnabledForStudents(next);
    broadcastRoom3DAccessSignal(classId, next);
    startTransition(async () => {
      const res = await setClassRoom3DEnabledAction(classId, next);
      if (!res.ok) {
        setEnabledForStudents(!next);
      }
    });
  };

  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-background/80 p-0.5 shadow-2xs">
      <Button
        asChild
        size="sm"
        className="h-8 gap-1.5 rounded-full bg-gradient-to-r from-[#0D9488] to-[#0284C7] px-3 text-white shadow-sm shadow-teal-500/25 hover:opacity-95"
      >
        <Link href={href} onClick={() => setClicked(true)}>
          <Room3DLinkInner
            clicked={clicked}
            classCode={classCode}
            variant="teacher-button"
          />
        </Link>
      </Button>

      {classId && (
        <button
          type="button"
          disabled={isPending}
          onClick={handleToggleAccess}
          title={
            enabledForStudents
              ? "Phòng 3D đang MỞ cho học sinh — bấm để TẮT (tránh học sinh chơi trong giờ học)"
              : "Phòng 3D đang TẮT với học sinh — bấm để MỞ LẠI cho lớp"
          }
          className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-colors ${
            enabledForStudents
              ? "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
              : "bg-rose-500/15 text-rose-700 hover:bg-rose-500/25 dark:text-rose-300"
          }`}
        >
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : enabledForStudents ? (
            <Unlock className="size-3.5" />
          ) : (
            <Lock className="size-3.5" />
          )}
          <span>{enabledForStudents ? "Mở HS" : "Đã tắt HS"}</span>
        </button>
      )}
    </div>
  );
}

/** Nút Bật / Tắt Phòng 3D hàng loạt cho TẤT CẢ các lớp trên trang Danh sách Lớp của Giáo viên (`/teacher`). */
export function TeacherGlobalRoom3DToggle({
  initialAllDisabled,
  classIds,
}: {
  initialAllDisabled: boolean;
  classIds: string[];
}) {
  const [allDisabled, setAllDisabled] = useState(initialAllDisabled);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setAllDisabled(initialAllDisabled);
  }, [initialAllDisabled]);

  const handleToggleAll = () => {
    if (isPending) return;
    const nextEnabled = allDisabled;
    setAllDisabled(!nextEnabled);
    for (const cid of classIds) {
      broadcastRoom3DAccessSignal(cid, nextEnabled);
    }
    startTransition(async () => {
      const res = await setAllClassesRoom3DEnabledAction(nextEnabled);
      if (!res.ok) {
        setAllDisabled(nextEnabled);
      }
    });
  };

  return (
    <Button
      type="button"
      variant="outline"
      disabled={isPending}
      onClick={handleToggleAll}
      title={
        allDisabled
          ? "Phòng 3D đang TẮT ở toàn bộ các lớp — bấm để MỞ LẠI cho học sinh"
          : "Bấm để TẮT Phòng 3D ở toàn bộ các lớp (ẩn tab Phòng 3D phía học sinh để tập trung học bài)"
      }
      className={
        allDisabled
          ? "border-rose-500/35 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:border-rose-400/35 dark:text-rose-300"
          : "border-teal-500/35 bg-teal-500/8 text-teal-700 hover:bg-teal-500/15 dark:border-teal-400/30 dark:text-teal-300"
      }
    >
      {isPending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Power className="size-4" />
      )}
      <span>{allDisabled ? "Phòng 3D: Đã tắt hết" : "Tắt Phòng 3D (Tất cả)"}</span>
    </Button>
  );
}

/** Lớp phủ kích hoạt ngay lập tức khi Học viên bấm nút "Phòng 3D". */
export function StudentRoom3DPendingOverlay({
  clicked,
  classCode,
}: {
  clicked: boolean;
  classCode?: string;
}) {
  return (
    <Room3DLinkInner
      clicked={clicked}
      classCode={classCode}
      variant="student-overlay-only"
    />
  );
}
