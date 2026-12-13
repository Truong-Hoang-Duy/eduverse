"use client";

import { ArrowLeft, Loader2, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  buildRoom3DLobbyAccessTopic,
  extractRoom3DAccessPayload,
  isRoom3DEnabledForClass,
} from "@/lib/classroom3d/room-access";
import { createClient } from "@/lib/supabase/client";

/**
 * Thẻ thông báo khi Phòng 3D tạm tắt: tự động kiểm tra tươi từ DB & lắng nghe Realtime
 * để ngay khoảnh khắc thầy giáo bấm "Mở HS", màn hình tự mở thẳng vào Thành phố 3D
 * mà học viên không bị kẹt bởi Router Cache hay phải bấm F5 thủ công.
 */
export function StudentRoom3DPausedNotice({
  classId,
  classCode,
  teacherId,
  backHref,
}: {
  classId: string;
  classCode: string;
  teacherId?: string;
  backHref: string;
}) {
  const router = useRouter();
  const [reopening, setReopening] = useState(false);

  const triggerReopen = useCallback(() => {
    setReopening(true);
    router.refresh();
  }, [router]);

  const checkLiveAccess = useCallback(async () => {
    if (!teacherId) return;
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("user_avatars")
        .select("config")
        .eq("user_id", teacherId)
        .maybeSingle();
      if (!error && isRoom3DEnabledForClass(data?.config, classId)) {
        triggerReopen();
      }
    } catch {
      // ignore transient network failure
    }
  }, [classId, teacherId, triggerReopen]);

  useEffect(() => {
    void checkLiveAccess();

    const handleFocus = () => {
      void checkLiveAccess();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void checkLiveAccess();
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
          if (extractRoom3DAccessPayload(payload) === true) {
            triggerReopen();
          }
        })
        .subscribe();

      cleanupChannel = () => {
        void supabase.removeChannel(channel);
      };
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      cleanupChannel?.();
    };
  }, [classId, checkLiveAccess, triggerReopen]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center rounded-3xl border border-border/80 bg-card p-8 text-center shadow-sm">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-rose-500/12 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
        {reopening ? (
          <Loader2 className="size-7 animate-spin text-teal-600 dark:text-teal-300" />
        ) : (
          <Lock className="size-7" />
        )}
      </div>
      <h2 className="text-lg font-bold tracking-tight">
        {reopening
          ? "Thầy vừa mở Phòng 3D — đang vào phòng..."
          : "Phòng 3D hiện đang tạm tắt"}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {reopening ? (
          <>
            Đang kết nối vào Thành phố 3D của lớp <strong>{classCode}</strong>...
          </>
        ) : (
          <>
            Thầy giáo đang tạm tắt Phòng 3D của lớp <strong>{classCode}</strong>{" "}
            để các em tập trung học bài và hoàn thiện sản phẩm cuối khóa. Ngay
            khi thầy mở lại vào giờ giải lao, Phòng 3D sẽ tự động mở ra nhé!
          </>
        )}
      </p>
      <Button asChild className="mt-5 rounded-full">
        <Link href={backHref}>
          <ArrowLeft className="size-4" />
          <span>Quay lại Sản phẩm của tôi</span>
        </Link>
      </Button>
    </div>
  );
}
