import {
  ArrowLeft,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  CircleDashed,
  Clock,
  Dices,
  Rocket,
  Share2,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CollapsibleCard } from "@/components/collapsible-card";
import { TeacherRoom3DFeedbackButton } from "@/components/classroom3d/hud/game-feedback-dialog";
import { TeacherRoom3DButton } from "@/components/classroom3d/room-3d-loading-screen";
import { StudioFadeIn, TrackIcon } from "@/components/motion/studio-motion";
import { ProductTutorialTv } from "@/components/product-tutorial-tv";
import type { ProjectView } from "@/components/project-card";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { driveLinksOfStudents } from "@/lib/actions/drive-link";
import { listRoom3DFeedbacksAction } from "@/lib/actions/room3d-feedback";
import { isRoom3DEnabledForClass } from "@/lib/classroom3d/room-access";
import { getCourseTrackTheme } from "@/lib/course-theme";
import {
  getSessionFormatBadge,
  resolveSessionFormat,
} from "@/lib/session-format";
import { isSubstituteSession } from "@/lib/session-substitute";
import { isShowcaseExpired } from "@/lib/showcase";
import { createClient } from "@/lib/supabase/server";
import type { ClassWithCourse, EnrollmentWithStudent } from "@/lib/types";
import { cn } from "@/lib/utils";

import {
  type ExistingReview,
  isHandled,
  resolveSessionReviewState,
} from "../../sessions/[id]/review-status";
import { AddStudentDialog } from "./add-student-dialog";
import { BreakScreen } from "./break-screen";
import { DeleteClassButton } from "./delete-class-button";
import { DuplicateClassDialog } from "./duplicate-class-dialog";
import { EditClassDialog } from "./edit-class-dialog";
import { GroupRandomizer } from "./group-randomizer";
import {
  ShowcasePanel,
  type ShowcaseRatingRow,
  type ShowcaseRow,
} from "./showcase-panel";
import {
  StudentsTable,
  type ClassOption,
  type StudentRow,
} from "./students-table";
import { TransferStudentDialog } from "./transfer-student-dialog";

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [
    { data: classData },
    { data: enrollmentsData },
    { data: allClasses },
    { data: sessionsData },
    { data: projectsData },
    { data: coursesData },
    { data: reviewsData },
    { data: showcaseData, error: showcaseError },
  ] = await Promise.all([
    supabase
      .from("classes")
      .select("*, courses(code, name)")
      .eq("id", id)
      .single(),
    supabase
      .from("enrollments")
      .select("*, profiles(id, full_name, username)")
      .eq("class_id", id)
      .order("sort_order", { ascending: true })
      .order("joined_at", { ascending: true }),
    supabase
      .from("classes")
      .select("id, class_code, total_sessions")
      .order("class_code"),
    supabase
      .from("sessions")
      .select(
        "id, session_number, title, content, session_date, review_context, is_periodic_test, is_project_period, is_final_presentation"
      )
      .eq("class_id", id)
      .order("session_number"),
    supabase
      .from("projects")
      .select(
        "id, student_id, name, description, features, image_urls, repo_url, demo_url, extra_notes, profiles!projects_student_id_fkey(full_name)"
      )
      .eq("class_id", id)
      .order("updated_at", { ascending: false }),
    supabase.from("courses").select("id, code, name").order("code"),
    supabase
      .from("student_reviews")
      .select(
        "session_id, student_id, strengths, improvements, ai_generated_comment, is_absent, sessions!inner(class_id)"
      )
      .eq("sessions.class_id", id),
    // Link triển lãm gửi phụ huynh — gom vào cùng đợt đầu để tiết kiệm 1 vòng mạng.
    supabase
      .from("class_showcases")
      .select(
        "id, token, is_enabled, expires_at, intro, allow_ratings, allow_reactions, show_rating_results, hidden_student_ids, view_count, spotlight_project_id"
      )
      .eq("class_id", id)
      .maybeSingle(),
  ]);

  if (!classData) {
    notFound();
  }

  const cls = classData as ClassWithCourse;
  let enrollments = (enrollmentsData ?? []) as EnrollmentWithStudent[];
  if (!enrollmentsData) {
    // Graceful fallback nếu DB chưa có cột sort_order
    const { data: fallbackEnrollments } = await supabase
      .from("enrollments")
      .select("*, profiles(id, full_name, username)")
      .eq("class_id", id)
      .order("joined_at");
    if (fallbackEnrollments) {
      enrollments = fallbackEnrollments as EnrollmentWithStudent[];
    }
  }

  const enrolledStudentIds = enrollments
    .filter((e) => e.profiles !== null)
    .map((e) => e.profiles!.id);

  const showcase = (showcaseData ?? null) as (ShowcaseRow & { id: string }) | null;
  // KHÔNG nuốt lỗi ở đây: nếu truy vấn hỏng (thiếu cột vì migration chưa dán,
  // RLS đổi...) thì `showcase` cũng là null y như khi chưa bật link — giáo viên
  // sẽ thấy 'Chưa bật' và tưởng link tự biến mất. Đã dính đúng lỗi này 2026-08-29.
  const showcaseLoadError = showcaseError
    ? `Không đọc được cấu hình link: ${showcaseError.message}`
    : null;

  const isShowcaseExpiredNow = showcase
    ? isShowcaseExpired(showcase.expires_at)
    : false;

  // Gom việc đọc link Drive của học viên và nhận xét phụ huynh (showcase_ratings)
  // vào cùng 1 lượt chạy song song thay vì xếp hàng chờ nhau.
  const [driveLinks, ratingResult, teacherAvatarRes, room3dFeedbackRes] =
    await Promise.all([
      driveLinksOfStudents(enrolledStudentIds),
      showcase
        ? isShowcaseExpiredNow
          ? supabase
              .from("showcase_ratings")
              .delete()
              .eq("showcase_id", showcase.id)
              .then(() => ({ data: null }))
          : supabase
              .from("showcase_ratings")
              .select(
                "id, project_id, score_product, score_presentation, score_creativity, comment, created_at"
              )
              .eq("showcase_id", showcase.id)
              .order("created_at", { ascending: false })
        : Promise.resolve({ data: null }),
      supabase
        .from("user_avatars")
        .select("config")
        .eq("user_id", cls.teacher_id)
        .maybeSingle(),
      listRoom3DFeedbacksAction(cls.id, false),
    ]);
  const room3DEnabledForStudents = isRoom3DEnabledForClass(
    teacherAvatarRes.data?.config,
    cls.id
  );

  const students: StudentRow[] = enrollments
    .filter((e) => e.profiles !== null)
    .map((e) => ({
      enrollmentId: e.id,
      studentId: e.profiles!.id,
      fullName: e.profiles!.full_name,
      username: e.profiles!.username,
      driveUrl: driveLinks[e.profiles!.id] ?? null,
      academicLevel: e.academic_level,
      sortOrder: e.sort_order,
    }));

  const allClassRows = (allClasses ?? []) as {
    id: string;
    class_code: string;
    total_sessions: number;
  }[];
  const otherClasses: ClassOption[] = allClassRows
    .filter((c) => c.id !== id)
    .map((c) => ({ id: c.id, classCode: c.class_code }));

  // Nguồn giáo án cho "Sao chép lớp": các lớp KHÁC lớp đang mở (user chốt
  // 2026-07-27 — không lấy giáo án từ lớp hiện tại), kèm số buổi để hiển thị.
  const curriculumSources = allClassRows
    .filter((c) => c.id !== id)
    .map((c) => ({
      id: c.id,
      classCode: c.class_code,
      totalSessions: c.total_sessions,
    }));

  let sessions = sessionsData ?? [];
  if (!sessionsData) {
    // Graceful fallback nếu DB chưa dán migration 20260911000000 (cột is_final_presentation)
    const { data: fallback } = await supabase
      .from("sessions")
      .select(
        "id, session_number, title, content, session_date, review_context, is_periodic_test, is_project_period"
      )
      .eq("class_id", id)
      .order("session_number");
    if (fallback) {
      sessions = fallback as typeof sessions;
    }
  }
  const filledSessions = sessions.filter((s) => Boolean(s.content)).length;

  const currentStudentIds = new Set(students.map((s) => s.studentId));
  const handledCountBySession = new Map<string, number>();
  for (const row of (reviewsData ?? []) as (ExistingReview & {
    session_id: string;
    student_id: string;
  })[]) {
    if (currentStudentIds.size > 0 && !currentStudentIds.has(row.student_id)) {
      continue;
    }
    if (!isHandled(row)) continue;
    handledCountBySession.set(
      row.session_id,
      (handledCountBySession.get(row.session_id) ?? 0) + 1
    );
  }

  const studentCount = students.length;
  const completedSessions = sessions.filter((s) => {
    if (isSubstituteSession(s)) return true;
    const handled = handledCountBySession.get(s.id) ?? 0;
    return (
      resolveSessionReviewState({ studentCount, handledCount: handled }) ===
      "completed"
    );
  }).length;

  // Tiến độ lớp = tỉ lệ buổi đã hoàn thành nhận xét cho cả lớp.
  const progressPercent =
    cls.total_sessions > 0
      ? Math.round((completedSessions / cls.total_sessions) * 100)
      : 0;

  const projects = (
    (projectsData ?? []) as unknown as {
      id: string;
      student_id: string;
      name: string;
      description: string | null;
      features: string[];
      image_urls: string[];
      repo_url: string | null;
      demo_url: string | null;
      extra_notes: string | null;
      profiles: { full_name: string } | null;
    }[]
  ).map(
    (p): ProjectView => ({
      id: p.id,
      name: p.name,
      description: p.description,
      features: p.features,
      image_urls: p.image_urls,
      repo_url: p.repo_url,
      drive_url: driveLinks[p.student_id] ?? null,
      demo_url: p.demo_url,
      extra_notes: p.extra_notes,
      authorName: p.profiles?.full_name ?? "Học viên",
    })
  );

  const authorByProject = new Map(projects.map((p) => [p.id, p.authorName]));
  const showcaseRatings: ShowcaseRatingRow[] = (ratingResult.data ?? []).map(
    (r) => ({
      id: r.id,
      studentName: authorByProject.get(r.project_id) ?? "Học viên",
      score_product: r.score_product,
      score_presentation: r.score_presentation,
      score_creativity: r.score_creativity,
      comment: r.comment,
      created_at: r.created_at,
    })
  );

  const trackTheme = getCourseTrackTheme(
    cls.courses?.code ?? cls.class_code,
    cls.courses?.name
  );

  return (
    <div className="space-y-6">
      <StudioFadeIn className="space-y-3">
        <Button asChild variant="outline" size="sm" className="rounded-full">
          <Link href="/teacher">
            <ArrowLeft className="size-3.5" />
            <span>Quay lại danh sách lớp</span>
          </Link>
        </Button>

        {/* Hero lớp học theo màu lộ trình môn */}
        <div className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-xs dark:border-white/10">
          <div className={cn("h-1.5 w-full", trackTheme.stripClass)} />
          <div
            className={cn(
              "flex flex-wrap items-start justify-between gap-4 bg-gradient-to-br p-5 sm:p-6",
              trackTheme.heroTintClass
            )}
          >
            <div className="flex min-w-0 items-start gap-3.5">
              <span
                className={cn(
                  "flex size-12 shrink-0 items-center justify-center rounded-2xl",
                  trackTheme.iconBgClass
                )}
              >
                <TrackIcon track={trackTheme.key} className="size-6" />
              </span>
              <div className="min-w-0">
                <h1 className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-2xl font-bold tracking-tight">
                  <span>Lớp {cls.class_code}</span>
                  {cls.courses && (
                    <span
                      className={cn(
                        "rounded-lg border px-2 py-0.5 font-mono text-xs font-semibold",
                        trackTheme.badgeClass
                      )}
                    >
                      {cls.courses.code} — {cls.courses.name}
                    </span>
                  )}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {cls.description || trackTheme.tagline}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <TeacherRoom3DButton
                href={`/teacher/classes/${cls.id}/room-3d`}
                classCode={cls.class_code}
                classId={cls.id}
                initialEnabledForStudents={room3DEnabledForStudents}
              />
              <TeacherRoom3DFeedbackButton
                classId={cls.id}
                classCode={cls.class_code}
                initialNewCount={room3dFeedbackRes.stats.newCount}
              />
              <ProductTutorialTv classCode={cls.class_code} />
              <BreakScreen classCode={cls.class_code} />
              <EditClassDialog
                classId={cls.id}
                classCode={cls.class_code}
                courseId={cls.course_id}
                description={cls.description}
                courses={coursesData ?? []}
              />
              <DuplicateClassDialog
                sourceClassCode={cls.class_code}
                courseId={cls.course_id}
                description={cls.description}
                curriculumSources={curriculumSources}
                courses={coursesData ?? []}
                students={students.map((s) => ({
                  id: s.studentId,
                  fullName: s.fullName,
                }))}
              />
              <DeleteClassButton classId={cls.id} classCode={cls.class_code} />
            </div>
          </div>
        </div>
      </StudioFadeIn>

      <StudioFadeIn delay={0.05}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Sĩ số"
            value={students.length}
            hint="Học viên trong lớp"
            tone="indigo"
            icon={<Users className="size-4" />}
          />
          <StatCard
            label="Buổi đã soạn"
            value={`${filledSessions}/${cls.total_sessions}`}
            hint="Buổi đã có nội dung"
            tone="sky"
            icon={<BookOpenCheck className="size-4" />}
          />
          <StatCard
            label="Sản phẩm"
            value={projects.length}
            hint="Sản phẩm cuối khóa đã khai báo"
            tone="amber"
            icon={<Rocket className="size-4" />}
          />
          <StatCard
            label="Tiến độ lớp"
            value={`${progressPercent}%`}
            hint={`${completedSessions}/${cls.total_sessions} buổi đã nhận xét`}
            progress={progressPercent}
            tone="emerald"
            icon={<TrendingUp className="size-4" />}
          />
        </div>
      </StudioFadeIn>

      <CollapsibleCard
        title="Lộ trình buổi học"
        description={`${completedSessions}/${cls.total_sessions} buổi đã hoàn tất nhận xét`}
        icon={<CalendarDays className="size-4" />}
        defaultOpen
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sessions.map((session) => {
            const filled = Boolean(session.content);
            const handledCount = handledCountBySession.get(session.id) ?? 0;
            const isSubstitute = isSubstituteSession(session);
            const reviewState = resolveSessionReviewState({
              studentCount,
              handledCount,
            });
            const isReviewed = reviewState === "completed";
            const isPartiallyReviewed = reviewState === "partial";
            const badge = getSessionFormatBadge(
              resolveSessionFormat(session),
              session.session_number,
              cls.total_sessions
            );
            return (
              <Link key={session.id} href={`/teacher/sessions/${session.id}`}>
                <div
                  className={cn(
                    "group flex h-full items-start gap-3 rounded-xl border bg-card/80 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md hover:shadow-primary/8",
                    isSubstitute || isReviewed
                      ? "border-emerald-500/25 bg-emerald-500/[0.03] dark:border-emerald-400/20"
                      : isPartiallyReviewed
                        ? "border-amber-500/30 bg-amber-500/[0.03] dark:border-amber-400/25"
                        : "border-border/80"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold transition-transform duration-200 group-hover:scale-105",
                      isSubstitute || isReviewed
                        ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs shadow-emerald-500/30"
                        : isPartiallyReviewed
                          ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-xs shadow-amber-500/30"
                          : "bg-muted text-muted-foreground"
                    )}
                  >
                    {session.session_number}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-semibold transition-colors group-hover:text-primary">
                        {session.title ?? `Buổi ${session.session_number}`}
                      </p>
                      {isSubstitute && (
                        <span className="inline-flex items-center rounded-md border border-emerald-500/30 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                          Dạy thay
                        </span>
                      )}
                      {badge && (
                        <span
                          className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      {isSubstitute ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="size-3.5" />
                          Người dạy thay
                        </span>
                      ) : isReviewed ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="size-3.5" />
                          Đã nhận xét
                        </span>
                      ) : isPartiallyReviewed ? (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                          <Clock className="size-3.5" />
                          Đang nhận xét ({handledCount}/{studentCount})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <CircleDashed className="size-3.5 opacity-60" />
                          Chưa nhận xét
                        </span>
                      )}
                      {session.session_date ? (
                        <span>
                          ·{" "}
                          {new Date(session.session_date).toLocaleDateString(
                            "vi-VN"
                          )}
                        </span>
                      ) : (
                        <span>
                          · {filled ? "Đã có nội dung" : "Chưa có nội dung"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </CollapsibleCard>

      <CollapsibleCard
        title={`Danh sách học viên (${students.length})`}
        icon={<Users className="size-4" />}
      >
        <div className="mb-3 flex flex-wrap justify-end gap-2">
          <TransferStudentDialog
            classId={cls.id}
            students={students.map((s) => ({
              enrollmentId: s.enrollmentId,
              fullName: s.fullName,
            }))}
            otherClasses={otherClasses}
          />
          <AddStudentDialog
            classId={cls.id}
            classCode={cls.class_code}
            existingStudentIds={students.map((s) => s.studentId)}
          />
        </div>
        <StudentsTable classId={cls.id} students={students} />
      </CollapsibleCard>

      <CollapsibleCard
        title="Bốc thăm ngẫu nhiên"
        description="Bốc thăm cá nhân hoặc chia nhóm thuyết trình trực tiếp trên lớp"
        icon={<Dices className="size-4" />}
      >
        <GroupRandomizer
          classCode={cls.class_code}
          students={students.map((s) => ({ id: s.studentId, name: s.fullName }))}
        />
      </CollapsibleCard>

      <CollapsibleCard
        title="Tổng kết khóa học"
        description="Trang công khai xem sản phẩm cả lớp — gửi link hoặc chiếu QR trong buổi tổng kết"
        icon={<Share2 className="size-4" />}
      >
        <ShowcasePanel
          classId={cls.id}
          classCode={cls.class_code}
          showcase={showcase}
          loadError={showcaseLoadError}
          students={students.map((s) => ({
            id: s.studentId,
            fullName: s.fullName,
          }))}
          ratings={showcaseRatings}
          projects={projects}
        />
      </CollapsibleCard>
    </div>
  );
}
