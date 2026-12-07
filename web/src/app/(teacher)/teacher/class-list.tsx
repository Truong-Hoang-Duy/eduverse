"use client";

import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Search,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import {
  SpotlightCard,
  StudioStagger,
  StudioStaggerItem,
  TrackIcon,
} from "@/components/motion/studio-motion";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { compareCoursesByRoadmap } from "@/lib/course-sort";
import { getCourseTrackTheme } from "@/lib/course-theme";
import { cn } from "@/lib/utils";

import { EditCourseDialog } from "./edit-course-dialog";

export interface ClassItem {
  id: string;
  classCode: string;
  courseId: string;
  courseCode: string;
  courseName: string;
  courseDescription: string | null;
  totalSessions: number;
  studentCount: number;
  description: string | null;
  /** Buổi cuối đã nhận xét xong mọi học viên — xem `lib/class-completion.ts`. */
  completed: boolean;
}

type StatusFilter = "active" | "completed" | "all";

const STATUS_LABELS: Record<StatusFilter, string> = {
  active: "Chưa hoàn thành",
  completed: "Đã hoàn thành",
  all: "Tất cả",
};

export function ClassList({ classes }: { classes: ClassItem[] }) {
  const [query, setQuery] = useState("");
  // Mặc định chỉ hiện lớp còn hoạt động — lớp cũ dồn lại qua từng khóa sẽ chôn
  // mất lớp đang dạy nếu để "Tất cả".
  const [status, setStatus] = useState<StatusFilter>("active");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return classes.filter((c) => {
      if (status === "active" && c.completed) return false;
      if (status === "completed" && !c.completed) return false;
      if (!q) return true;
      return (
        c.classCode.toLowerCase().includes(q) ||
        c.courseName.toLowerCase().includes(q) ||
        c.courseCode.toLowerCase().includes(q)
      );
    });
  }, [classes, query, status]);

  // Gom theo khóa, giữ thứ tự lộ trình chuẩn.
  const groups = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        code: string;
        name: string;
        description: string | null;
        items: ClassItem[];
      }
    >();
    for (const cls of filtered) {
      const group = map.get(cls.courseId);
      if (group) group.items.push(cls);
      else
        map.set(cls.courseId, {
          id: cls.courseId,
          code: cls.courseCode,
          name: cls.courseName,
          description: cls.courseDescription,
          items: [cls],
        });
    }
    return [...map.values()]
      .map((group) => ({
        ...group,
        items: [...group.items].sort((a, b) =>
          a.classCode.localeCompare(b.classCode, "vi", { numeric: true })
        ),
      }))
      .sort(compareCoursesByRoadmap);
  }, [filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold tracking-tight">Danh sách lớp</h2>
          <span className="rounded-full border border-border/80 bg-card px-2.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
            {filtered.length} lớp
          </span>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Select
            value={status}
            onValueChange={(v) => setStatus(v as StatusFilter)}
          >
            <SelectTrigger
              size="sm"
              className="h-9 w-44 rounded-xl bg-card"
              aria-label="Lọc theo trạng thái lớp"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(STATUS_LABELS) as StatusFilter[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {STATUS_LABELS[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm mã lớp hoặc tên khóa..."
              className="h-9 w-full pl-9"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="glass-card border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
          {query
            ? `Không có lớp nào khớp "${query}".`
            : status === "active"
              ? "Không có lớp nào chưa hoàn thành — chọn “Đã hoàn thành” hoặc “Tất cả” để xem lớp cũ."
              : status === "completed"
                ? "Chưa có lớp nào hoàn thành (lớp xong khi buổi cuối đã nhận xét đủ học viên)."
                : "Chưa có lớp nào — mở lớp mới bằng nút phía trên."}
        </div>
      )}

      {groups.map((group) => {
        const theme = getCourseTrackTheme(group.code, group.name);
        return (
          <section key={group.code} className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-xl",
                  theme.iconBgClass
                )}
              >
                <TrackIcon track={theme.key} className="size-4" />
              </span>
              <span
                className={cn(
                  "rounded-lg border px-2 py-0.5 font-mono text-xs font-bold",
                  theme.badgeClass
                )}
              >
                {group.code}
              </span>
              <h3 className="font-bold tracking-tight">{group.name}</h3>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {group.items.length} lớp
              </span>
              <EditCourseDialog
                courseId={group.id}
                code={group.code}
                name={group.name}
                description={group.description}
              />
            </div>

            <StudioStagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((cls) => (
                <StudioStaggerItem key={cls.id}>
                  <Link
                    href={`/teacher/classes/${cls.id}`}
                    prefetch={true}
                    className="block h-full rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <SpotlightCard
                      spotlightColor={theme.spotlightColor}
                      className="h-full"
                    >
                      <div className={cn("h-1 w-full", theme.stripClass)} />
                      <div className="flex h-[calc(100%-4px)] flex-col justify-between p-4.5">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="truncate text-lg font-bold tracking-tight transition-colors group-hover/spot:text-primary">
                              {cls.classCode}
                            </span>
                            {cls.completed && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-300">
                                <CheckCircle2 className="size-3" />
                                Hoàn thành
                              </span>
                            )}
                          </div>

                          {cls.description ? (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                              {cls.description}
                            </p>
                          ) : (
                            <p className="mt-1.5 text-xs text-muted-foreground/80">
                              {theme.tagline}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <span className="inline-flex items-center gap-1 rounded-full bg-muted/70 px-2 py-0.5 font-medium text-foreground/80">
                              <Calendar className="size-3 text-primary" />
                              {cls.totalSessions} buổi
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-muted/70 px-2 py-0.5 font-medium text-foreground/80">
                              <Users className="size-3 text-primary" />
                              {cls.studentCount} HV
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-semibold text-primary opacity-80 transition-all group-hover/spot:opacity-100">
                            <span>Mở</span>
                            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover/spot:translate-x-0.5" />
                          </span>
                        </div>
                      </div>
                    </SpotlightCard>
                  </Link>
                </StudioStaggerItem>
              ))}
            </StudioStagger>
          </section>
        );
      })}
    </div>
  );
}
