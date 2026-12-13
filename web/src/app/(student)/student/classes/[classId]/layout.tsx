import { Calendar } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { TrackIcon } from "@/components/motion/studio-motion";
import { isRoom3DEnabledForClass } from "@/lib/classroom3d/room-access";
import { getCourseTrackTheme } from "@/lib/course-theme";
import { requireRole } from "@/lib/get-profile";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

import { ClassSwitcher, type StudentClassOption } from "./class-switcher";
import { StudentSectionTabs } from "./section-tabs";

interface EnrollmentClassRow {
  class_id: string;
  classes: {
    id: string;
    class_code: string;
    total_sessions: number;
    teacher_id: string;
    courses: { code: string; name: string } | null;
  } | null;
}

/**
 * Khung sản phẩm của một lớp: chặn học viên KHÔNG học lớp này, hiển thị Hero lớp học
 * kèm dropdown đổi lớp (CHỈ hiện khi em tham gia ≥2 lớp) và 2 pill chuyển nhanh
 * (Sản phẩm của tôi ↔ Sản phẩm của lớp).
 */
export default async function StudentClassLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const profile = await requireRole("student");
  const supabase = await createClient();

  const { data } = await supabase
    .from("enrollments")
    .select(
      "class_id, classes(id, class_code, total_sessions, teacher_id, courses(code, name))"
    )
    .eq("student_id", profile.id)
    .order("joined_at", { ascending: false });

  const enrollments = ((data ?? []) as unknown as EnrollmentClassRow[]).filter(
    (row) => row.classes !== null
  );

  const currentEnrollment = enrollments.find((e) => e.class_id === classId);
  if (!currentEnrollment || !currentEnrollment.classes) {
    notFound();
  }

  const cls = currentEnrollment.classes;
  const { data: teacherAvatarRow } = await supabase
    .from("user_avatars")
    .select("config")
    .eq("user_id", cls.teacher_id)
    .maybeSingle();
  const room3DEnabled = isRoom3DEnabledForClass(
    teacherAvatarRow?.config,
    classId
  );

  const theme = getCourseTrackTheme(
    cls.courses?.code ?? cls.class_code,
    cls.courses?.name
  );

  const classOptions: StudentClassOption[] = enrollments.map((row) => ({
    id: row.classes!.id,
    classCode: row.classes!.class_code,
    courseCode: row.classes!.courses?.code ?? null,
    courseName: row.classes!.courses?.name ?? null,
  }));

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card shadow-xs dark:border-white/10">
        <div className={cn("h-1.5 w-full", theme.stripClass)} />
        <div
          className={cn(
            "bg-gradient-to-br p-4 sm:p-5",
            theme.heroTintClass
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-3.5">
              <span
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-2xl",
                  theme.iconBgClass
                )}
              >
                <TrackIcon track={theme.key} className="size-5" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                    Lớp {cls.class_code}
                  </h1>
                  {cls.courses?.code && (
                    <span
                      className={cn(
                        "rounded-lg border px-2 py-0.5 font-mono text-xs font-semibold",
                        theme.badgeClass
                      )}
                    >
                      {cls.courses.code}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-card/85 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                    <Calendar className="size-3 text-primary" />
                    {cls.total_sessions} buổi
                  </span>
                  <ClassSwitcher
                    currentClassId={classId}
                    classes={classOptions}
                  />
                </div>
                <p className="truncate text-xs text-muted-foreground sm:text-sm">
                  {cls.courses?.name ?? "Khóa học"} · {theme.tagline}
                </p>
              </div>
            </div>

            <StudentSectionTabs
              classId={classId}
              classCode={cls.class_code}
              teacherId={cls.teacher_id}
              room3DEnabled={room3DEnabled}
            />
          </div>
        </div>
      </div>

      {children}
    </div>
  );
}
