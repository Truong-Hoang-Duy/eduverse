import { ArrowLeft, Lock } from "lucide-react";
import Link from "next/link";

import { Classroom3DLoader } from "@/components/classroom3d/classroom-loader";
import { Button } from "@/components/ui/button";
import { loadClassroom3DData } from "@/lib/classroom3d/load-room-data";

export const metadata = {
  title: "Phòng lớp 3D — CodeLuma",
};

export default async function StudentClassroom3DPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const roomData = await loadClassroom3DData(classId, "student");

  if (roomData.room3DEnabledForStudents === false) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center rounded-3xl border border-border/80 bg-card p-8 text-center shadow-sm">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-rose-500/12 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
          <Lock className="size-7" />
        </div>
        <h2 className="text-lg font-bold tracking-tight">
          Phòng 3D hiện đang tạm tắt
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Thầy giáo đang tạm tắt Phòng 3D của lớp{" "}
          <strong>{roomData.classCode}</strong> để các em tập trung học bài và
          hoàn thiện sản phẩm cuối khóa. Khi thầy mở lại vào giờ giải lao, tab
          Phòng 3D sẽ xuất hiện trở lại nhé!
        </p>
        <Button asChild className="mt-5 rounded-full">
          <Link href={roomData.backHref}>
            <ArrowLeft className="size-4" />
            <span>Quay lại Sản phẩm của tôi</span>
          </Link>
        </Button>
      </div>
    );
  }

  return <Classroom3DLoader roomData={roomData} />;
}
