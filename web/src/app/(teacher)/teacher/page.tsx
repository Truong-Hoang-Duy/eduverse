import {
  BookOpen,
  GraduationCap,
  Repeat,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";

import { StudioFadeIn } from "@/components/motion/studio-motion";
import { TeacherGlobalRoom3DToggle } from "@/components/classroom3d/room-3d-loading-screen";
import { PageHeader } from "@/components/page-header";
import { ProductTutorialTv } from "@/components/product-tutorial-tv";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listSubstituteClasses } from "@/lib/actions/substitute-classes";
import { isClassCompleted } from "@/lib/class-completion";
import { parseTeacherRoom3DAccess } from "@/lib/classroom3d/room-access";
import { sortCoursesByRoadmap } from "@/lib/course-sort";
import { isSubstituteSession } from "@/lib/session-substitute";
import { createClient } from "@/lib/supabase/server";
import type { Class, Course } from "@/lib/types";

import { ClassForm, type CourseOption } from "./class-form";
import { ClassList, type ClassItem } from "./class-list";
import { CourseForm } from "./course-form";
import {
  type CurriculumClassChoice,
  LmsImportClassDialog,
} from "./lms-import-class-dialog";
import { type ExistingReview, isHandled } from "./sessions/[id]/review-status";

export const metadata = { title: "Lớp học — CodeLuma" };

interface ClassRow extends Class {
  enrollments: { count: number }[];
}

function nextClassCode(courseCode: string, classes: ClassRow[]): string {
  const numbers = classes
    .filter((c) => c.class_code.startsWith(courseCode))
    .map((c) => Number(c.class_code.slice(courseCode.length)))
    .filter((n) => Number.isFinite(n));
  const next = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `${courseCode}${String(next).padStart(2, "0")}`;
}

export default async function TeacherDashboard({
  searchParams,
}: {
  searchParams: Promise<{ import?: string }>;
}) {
  const [supabase, sp] = await Promise.all([createClient(), searchParams]);

  // Gom cả 4 query ban đầu vào Promise.all song song để không tăng roundtrip.
  const [
    { data: coursesData },
    { data: classesData },
    { data: sessionsData },
    substituteClasses,
    {
      data: { user: teacherUser },
    },
  ] = await Promise.all([
    supabase.from("courses").select("*").order("code"),
    supabase
      .from("classes")
      .select("*, enrollments(count)")
      .order("class_code"),
    supabase
      .from("sessions")
      .select("id, class_id, session_number, content, review_context"),
    listSubstituteClasses(),
    supabase.auth.getUser(),
  ]);

  const { data: teacherAvatarRow } = teacherUser
    ? await supabase
        .from("user_avatars")
        .select("config")
        .eq("user_id", teacherUser.id)
        .maybeSingle()
    : { data: null };
  const room3DAccess = parseTeacherRoom3DAccess(teacherAvatarRow?.config);

  const courses = sortCoursesByRoadmap((coursesData ?? []) as Course[]);
  const classes = (classesData ?? []) as ClassRow[];

  const lastSessionByClass = new Map<
    string,
    { id: string; review_context?: string | null }
  >();
  const filledSessionsCountByClass = new Map<string, number>();
  for (const s of sessionsData ?? []) {
    if (s.content && s.content.trim()) {
      filledSessionsCountByClass.set(
        s.class_id,
        (filledSessionsCountByClass.get(s.class_id) ?? 0) + 1
      );
    }
  }
  for (const cls of classes) {
    const last = (sessionsData ?? []).find(
      (s) => s.class_id === cls.id && s.session_number === cls.total_sessions
    );
    if (last) lastSessionByClass.set(cls.id, last);
  }

  const lastSessionIds = [...lastSessionByClass.values()].map((s) => s.id);
  const { data: lastReviewsData } = lastSessionIds.length
    ? await supabase
        .from("student_reviews")
        .select("session_id, strengths, improvements, ai_generated_comment, is_absent")
        .in("session_id", lastSessionIds)
    : { data: [] };

  const handledCountBySession = new Map<string, number>();
  for (const row of (lastReviewsData ?? []) as (ExistingReview & {
    session_id: string;
  })[]) {
    if (!isHandled(row)) continue;
    handledCountBySession.set(
      row.session_id,
      (handledCountBySession.get(row.session_id) ?? 0) + 1
    );
  }

  const courseOptions: CourseOption[] = courses.map((course) => ({
    id: course.id,
    code: course.code,
    name: course.name,
    suggestedCode: nextClassCode(
      course.code,
      classes.filter((c) => c.course_id === course.id)
    ),
  }));

  const classItems: ClassItem[] = classes.map((cls) => {
    const course = courses.find((c) => c.id === cls.course_id);
    const studentCount = cls.enrollments[0]?.count ?? 0;
    const lastSession = lastSessionByClass.get(cls.id);
    return {
      id: cls.id,
      classCode: cls.class_code,
      courseId: cls.course_id,
      courseCode: course?.code ?? "",
      courseName: course?.name ?? "",
      courseDescription: course?.description ?? null,
      totalSessions: cls.total_sessions,
      studentCount,
      description: cls.description,
      completed: isClassCompleted({
        studentCount,
        handledCount: lastSession
          ? (handledCountBySession.get(lastSession.id) ?? 0)
          : 0,
        isSubstitute: isSubstituteSession(lastSession),
      }),
    };
  });

  const curriculumClasses: CurriculumClassChoice[] = classes.map((cls) => {
    const course = courses.find((c) => c.id === cls.course_id);
    return {
      id: cls.id,
      classCode: cls.class_code,
      courseId: cls.course_id,
      courseCode: course?.code ?? "",
      totalSessions: cls.total_sessions,
      filledSessionsCount: filledSessionsCountByClass.get(cls.id) ?? 0,
    };
  });
  const existingClassCodes = classes.map((c) => c.class_code);

  const totalStudents = classItems.reduce((sum, c) => sum + c.studentCount, 0);
  const activeCount = classItems.filter((c) => !c.completed).length;
  const completedCount = classItems.length - activeCount;

  return (
    <div className="space-y-8">
      <StudioFadeIn>
        <PageHeader
          eyebrow={
            <>
              <Sparkles className="size-3" />
              Không gian giảng dạy
            </>
          }
          title="Khóa học & lớp học"
          description="Quản lý lộ trình khóa học, tiến độ buổi học và nhận xét học viên"
          action={
            <div className="flex flex-wrap gap-2">
              {classes.length > 0 && (
                <TeacherGlobalRoom3DToggle
                  initialAllDisabled={
                    room3DAccess.disabledForAllClasses ||
                    (classes.length > 0 &&
                      classes.every((c) =>
                        room3DAccess.disabledClassIds.includes(c.id)
                      ))
                  }
                  classIds={classes.map((c) => c.id)}
                />
              )}
              <ProductTutorialTv />
              <Button
                asChild
                variant="outline"
                className="border-indigo-500/35 bg-indigo-500/8 text-indigo-700 hover:bg-indigo-500/15 dark:border-indigo-400/30 dark:text-indigo-300"
              >
                <Link href="/teacher/substitute" prefetch={true}>
                  <Repeat className="size-4" />
                  <span>Dạy thay</span>
                  {substituteClasses.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-1 rounded-full bg-indigo-500/15 px-1.5 py-0 text-[10px] font-semibold text-indigo-700 dark:text-indigo-200"
                    >
                      {substituteClasses.length}
                    </Badge>
                  )}
                </Link>
              </Button>
              <CourseForm />
              <ClassForm courses={courseOptions} />
              <LmsImportClassDialog
                courses={courseOptions}
                curriculumClasses={curriculumClasses}
                existingClassCodes={existingClassCodes}
                autoImportFromLms={sp.import === "lms"}
              />
            </div>
          }
        />
      </StudioFadeIn>

      <StudioFadeIn delay={0.05}>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Khóa học"
            value={courses.length}
            hint="Chương trình đang giảng dạy"
            tone="indigo"
            icon={<BookOpen className="size-4" />}
          />
          <StatCard
            label="Lớp đang học"
            value={activeCount}
            hint={
              completedCount > 0
                ? `${completedCount} lớp đã hoàn thành`
                : "Lớp đang hoạt động"
            }
            tone="emerald"
            icon={<GraduationCap className="size-4" />}
          />
          <StatCard
            label="Học viên"
            value={totalStudents}
            hint="Tổng sĩ số trên tất cả các lớp"
            tone="amber"
            icon={<Users className="size-4" />}
          />
        </div>
      </StudioFadeIn>

      {courses.length === 0 ? (
        <StudioFadeIn delay={0.08}>
          <div className="glass-card flex flex-col items-center justify-center px-6 py-12 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/empty-studio-blueprint.jpg"
              alt="Chưa có khóa học nào"
              className="animate-studio-float mb-4 size-36 rounded-2xl object-cover shadow-md ring-1 ring-border/60"
            />
            <p className="text-base font-semibold">Chưa có khóa học nào</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Tạo khóa học đầu tiên (VD: JSB — JavaScript Basic) ở góc trên phải,
              sau đó mở lớp để học viên tham gia.
            </p>
          </div>
        </StudioFadeIn>
      ) : (
        <ClassList classes={classItems} />
      )}
    </div>
  );
}
