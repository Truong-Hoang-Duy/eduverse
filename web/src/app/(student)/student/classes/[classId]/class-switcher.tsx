"use client";

import { ArrowLeftRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface StudentClassOption {
  id: string;
  classCode: string;
  courseCode: string | null;
  courseName: string | null;
}

/**
 * Dropdown chuyển lớp gọn gàng CHỈ HIỆN khi học viên tham gia từ 2 lớp trở lên
 * (VD vừa lên khóa mới hoặc học song song). Giữ nguyên tab đang xem (Sản phẩm của tôi / của lớp).
 */
export function ClassSwitcher({
  currentClassId,
  classes,
}: {
  currentClassId: string;
  classes: StudentClassOption[];
}) {
  const router = useRouter();
  const pathname = usePathname();

  if (classes.length < 2) return null;

  const isGallery = pathname.endsWith("/gallery");
  const subRoute = isGallery ? "gallery" : "projects";

  return (
    <div className="inline-flex items-center gap-1.5">
      <ArrowLeftRight className="size-3.5 shrink-0 text-muted-foreground" />
      <Select
        value={currentClassId}
        onValueChange={(nextId) => {
          if (nextId && nextId !== currentClassId) {
            router.push(`/student/classes/${nextId}/${subRoute}`);
          }
        }}
      >
        <SelectTrigger
          size="sm"
          aria-label="Chọn lớp học"
          className="h-8 gap-1.5 rounded-xl border-primary/25 bg-card/90 text-xs font-semibold shadow-2xs"
        >
          <SelectValue placeholder="Chọn lớp" />
        </SelectTrigger>
        <SelectContent>
          {classes.map((cls) => (
            <SelectItem key={cls.id} value={cls.id}>
              <span className="font-semibold">Lớp {cls.classCode}</span>
              {cls.courseCode && (
                <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                  ({cls.courseCode})
                </span>
              )}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
