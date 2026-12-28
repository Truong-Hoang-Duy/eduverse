import Link from "next/link";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireProfile } from "@/lib/get-profile";
import { createClient } from "@/lib/supabase/server";

import type { PriorReviewHistoryItem } from "@/lib/actions/reviews";
import { parseFinalEvaluation } from "@/lib/final-evaluation-storage";
import { splitStudentNoteAndGradingSummaryFallback } from "@/lib/review-drafts";
import type { SpckProjectSnapshot } from "@/lib/spck-project-audit";

import { ReviewList } from "./review-list";
import {
  type ExistingReview,
  isHandled,
  type PriorSelection,
} from "./review-status";
import { type CopyFromSession, SessionForm } from "./session-form";
import { ZaloPanel } from "./zalo-panel";
import {
  resolveSessionFormat,
  type SessionFormat,
} from "@/lib/session-format";
import { isSubstituteSession } from "@/lib/session-substitute";
import { SubstituteToggle } from "./substitute-toggle";

interface SessionRow {
  id: string;
  class_id: string;
  session_number: number;
  title: string | null;
  content: string | null;
  review_context: string | null;
  is_periodic_test: boolean;
  is_project_period: boolean;
  is_final_presentation?: boolean;
  is_substitute?: boolean;
  session_date: string | null;
  classes: {
    class_code: string;
    total_sessions?: number;
    courses: { name: string; code?: string } | null;
  } | null;
}

interface EnrollmentRow {
  profiles: { id: string; full_name: string } | null;
  academic_level: string | null;
}

interface ReviewRow extends ExistingReview {
  student_id: string;
}

interface PriorReviewRow {
  student_id: string;
  ai_generated_comment: string | null;
  strengths: string[];
  improvements: string[];
  is_absent: boolean;
  is_makeup_done?: boolean;
  student_note?: string | null;
  grading_summary?: string | null;
  sessions: {
    id: string;
    session_number: number;
    title?: string | null;
    content?: string | null;
    review_context?: string | null;
    is_substitute?: boolean | null;
    is_periodic_test?: boolean | null;
    is_project_period?: boolean | null;
    is_final_presentation?: boolean | null;
  } | null;
}

/**
 * Server Action của trang này có thể gọi Gemini cho CẢ LỚP một lượt ("áp nhận
 * xét giống buổi trước"), mà ai-service nằm trên Render free — cold start
 * 30–60s. Mặc định của Vercel không đủ cho ca xấu nhất đó.
 */
export const maxDuration = 60;

/** Buổi trước gần nhất tối đa 3 buổi để AI tránh lặp lời văn giữa các buổi. */
const MAX_PRIOR_COMMENTS = 3;
/** Giới hạn số buổi trước hiện trong combo copy — tránh dropdown quá dài. */
const MAX_PRIOR_SELECTIONS = 5;

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { id } = await params;

  const [
    { data: initialSessionData },
    { data: optionsData },
    { data: templatesData },
  ] = await Promise.all([
    supabase
      .from("sessions")
      .select(
        "id, class_id, session_number, title, content, review_context, is_periodic_test, is_project_period, is_final_presentation, session_date, classes(class_code, total_sessions, courses(name, code))"
      )
      .eq("id", id)
      .single(),
    supabase
      .from("review_options")
      .select("id, category, label, skill_group")
      .eq("teacher_id", profile.id)
      .order("label"),
    supabase
      .from("zalo_templates")
      .select("id, name")
      .eq("teacher_id", profile.id)
      .not("name", "like", "__CODE_SNIPPET__:%")
      .not("name", "like", "__SUBSTITUTE_CLASS__:%")
      .order("name"),
  ]);

  let sessionData = initialSessionData;
  if (!sessionData) {
    // Graceful fallback nếu DB chưa dán migration 20260911000000 (cột is_final_presentation)
    const fallback = await supabase
      .from("sessions")
      .select(
        "id, class_id, session_number, title, content, review_context, is_periodic_test, is_project_period, session_date, classes(class_code, total_sessions, courses(name, code))"
      )
      .eq("id", id)
      .single();
    sessionData = fallback.data as unknown as typeof sessionData;
  }

  if (!sessionData) {
    notFound();
  }
  const session = sessionData as unknown as SessionRow;

  const hasFinalColumn =
    (sessionData as unknown as { is_final_presentation?: boolean })
      ?.is_final_presentation !== undefined;
  const isFinalPresentation = hasFinalColumn
    ? Boolean(session.is_final_presentation)
    : !session.is_periodic_test &&
      !session.is_project_period &&
      session.session_number === 14;

  const isFinalSession =
    session.session_number === 14 ||
    (Boolean(session.classes?.total_sessions) &&
      session.session_number === session.classes?.total_sessions);

  const isSubstitute = isSubstituteSession(session);

  const currentSessionFormat = resolveSessionFormat({
    session_number: session.session_number,
    is_periodic_test: session.is_periodic_test,
    is_project_period: session.is_project_period,
    is_final_presentation: isFinalPresentation,
  });

  const [
    { data: enrollments },
    reviewsRes,
    priorReviewsRes,
    { data: projectsData },
  ] = await Promise.all([
    supabase
      .from("enrollments")
      .select("profiles(id, full_name), academic_level")
      .eq("class_id", session.class_id)
      .order("sort_order", { ascending: true })
      .order("joined_at", { ascending: true }),
    supabase
      .from("student_reviews")
      .select(
        "student_id, strengths, improvements, ai_generated_comment, is_absent, is_makeup_done, student_note, grading_summary"
      )
      .eq("session_id", session.id),
    // Nhận xét các buổi khác (cùng lớp) — phục vụ: (1) AI tránh lặp lời văn,
    // (2) copy điểm mạnh/cải thiện, (3) tổng hợp toàn khóa cho buổi thuyết trình,
    // (4) áp nhận xét giống buổi khác cho cả lớp theo hình thức buổi học.
    supabase
      .from("student_reviews")
      .select(
        hasFinalColumn
          ? "student_id, ai_generated_comment, strengths, improvements, is_absent, is_makeup_done, student_note, grading_summary, sessions!inner(id, session_number, title, content, class_id, review_context, is_periodic_test, is_project_period, is_final_presentation)"
          : "student_id, ai_generated_comment, strengths, improvements, is_absent, is_makeup_done, student_note, grading_summary, sessions!inner(id, session_number, title, content, class_id, review_context, is_periodic_test, is_project_period)"
      )
      .eq("sessions.class_id", session.class_id)
      .neq("sessions.id", session.id),
    supabase
      .from("projects")
      .select(
        "id, student_id, name, description, features, repo_url, demo_url, extra_notes, image_urls"
      )
      .eq("class_id", session.class_id),
  ]);

  let reviewsData = reviewsRes.data as ReviewRow[] | null;
  let priorReviewsData = priorReviewsRes.data as unknown as PriorReviewRow[] | null;
  let reviewsErr = reviewsRes.error;
  let priorErr = priorReviewsRes.error;

  if (
    reviewsErr?.message?.includes("grading_summary") ||
    priorErr?.message?.includes("grading_summary")
  ) {
    // Graceful fallback nếu DB live chưa kịp áp migration thêm cột grading_summary
    const [retryReviews, retryPrior] = await Promise.all([
      supabase
        .from("student_reviews")
        .select(
          "student_id, strengths, improvements, ai_generated_comment, is_absent, is_makeup_done, student_note"
        )
        .eq("session_id", session.id),
      supabase
        .from("student_reviews")
        .select(
          hasFinalColumn
            ? "student_id, ai_generated_comment, strengths, improvements, is_absent, is_makeup_done, student_note, sessions!inner(id, session_number, title, content, class_id, review_context, is_periodic_test, is_project_period, is_final_presentation)"
            : "student_id, ai_generated_comment, strengths, improvements, is_absent, is_makeup_done, student_note, sessions!inner(id, session_number, title, content, class_id, review_context, is_periodic_test, is_project_period)"
        )
        .eq("sessions.class_id", session.class_id)
        .neq("sessions.id", session.id),
    ]);
    reviewsData = (retryReviews.data ?? []) as ReviewRow[];
    priorReviewsData = (retryPrior.data ?? []) as unknown as PriorReviewRow[];
    reviewsErr = retryReviews.error;
    priorErr = retryPrior.error;
  }

  if (
    reviewsErr?.message?.includes("student_note") ||
    priorErr?.message?.includes("student_note")
  ) {
    // Graceful fallback nếu DB live chưa kịp áp migration thêm cột student_note
    const [fallbackReviews, fallbackPrior] = await Promise.all([
      supabase
        .from("student_reviews")
        .select(
          "student_id, strengths, improvements, ai_generated_comment, is_absent, is_makeup_done"
        )
        .eq("session_id", session.id),
      supabase
        .from("student_reviews")
        .select(
          hasFinalColumn
            ? "student_id, ai_generated_comment, strengths, improvements, is_absent, is_makeup_done, sessions!inner(id, session_number, title, content, class_id, review_context, is_periodic_test, is_project_period, is_final_presentation)"
            : "student_id, ai_generated_comment, strengths, improvements, is_absent, is_makeup_done, sessions!inner(id, session_number, title, content, class_id, review_context, is_periodic_test, is_project_period)"
        )
        .eq("sessions.class_id", session.class_id)
        .neq("sessions.id", session.id),
    ]);
    reviewsData = (fallbackReviews.data ?? []) as ReviewRow[];
    priorReviewsData =
      (fallbackPrior.data ?? []) as unknown as PriorReviewRow[];
  }

  reviewsData = (reviewsData ?? []).map((r) => {
    const split = splitStudentNoteAndGradingSummaryFallback(
      r.student_note,
      r.grading_summary
    );
    return {
      ...r,
      student_note: split.studentNote || null,
      grading_summary: split.gradingSummary || null,
    };
  });
  // Bảng Đánh Giá Năng Lực (Buổi 5, 9, 14) — truy vấn RIÊNG để DB chưa áp migration
  // 20261228000000_student_reviews_final_evaluation.sql không kéo đổ cả trang:
  // lỗi cột thiếu → bỏ qua, editor lùi về bản nháp localStorage như trước.
  if (
    (session.is_periodic_test || isFinalPresentation) &&
    reviewsData.length > 0
  ) {
    const { data: evalRows, error: evalErr } = await supabase
      .from("student_reviews")
      .select("student_id, final_evaluation")
      .eq("session_id", session.id);
    if (evalErr) {
      if (!evalErr.message?.includes("final_evaluation")) {
        console.error("Không đọc được bảng đánh giá năng lực:", evalErr.message);
      }
    } else {
      const evalByStudent = new Map(
        (evalRows ?? []).map((row) => [
          row.student_id,
          parseFinalEvaluation(row.final_evaluation),
        ])
      );
      reviewsData = reviewsData.map((r) => ({
        ...r,
        final_evaluation: evalByStudent.get(r.student_id) ?? null,
      }));
    }
  }
  priorReviewsData = (priorReviewsData ?? []).map((r) => {
    const split = splitStudentNoteAndGradingSummaryFallback(
      r.student_note,
      r.grading_summary
    );
    return {
      ...r,
      student_note: split.studentNote || null,
      grading_summary: split.gradingSummary || null,
    };
  });

  let enrollmentRows = enrollments;
  if (!enrollments) {
    // Graceful fallback nếu DB chưa có cột sort_order
    const { data: fallbackEnrollments } = await supabase
      .from("enrollments")
      .select("profiles(id, full_name), academic_level")
      .eq("class_id", session.class_id)
      .order("joined_at");
    enrollmentRows = fallbackEnrollments;
  }

  const students = ((enrollmentRows ?? []) as unknown as EnrollmentRow[])
    .filter((e) => e.profiles !== null)
    .map((e) => ({ ...e.profiles!, academic_level: e.academic_level }));
  const reviews = (reviewsData ?? []) as ReviewRow[];
  const reviewByStudentId = new Map(reviews.map((r) => [r.student_id, r]));
  const options = optionsData ?? [];
  const sessionTitle = session.title ?? `Buổi ${session.session_number}`;

  // "Đã xử lý" = đã nhận xét HOẶC đã đánh vắng — buổi coi như xong với em đó.
  const handledCount = students.filter((s) =>
    isHandled(reviewByStudentId.get(s.id) ?? null)
  ).length;

  const projects = (projectsData ?? []) as (SpckProjectSnapshot & {
    student_id: string;
  })[];
  const projectByStudentId = new Map(projects.map((p) => [p.student_id, p]));

  const priorReviews = ((priorReviewsData ?? []) as unknown as PriorReviewRow[]).filter(
    (r) => !isSubstituteSession(r.sessions)
  );
  const priorCommentsByStudentId = new Map<string, string[]>();
  const priorSelectionsByStudentId = new Map<string, PriorSelection[]>();
  const allPriorReviewsByStudentId = new Map<string, PriorReviewHistoryItem[]>();

  for (const studentId of new Set(priorReviews.map((r) => r.student_id))) {
    const mine = priorReviews
      .filter(
        (r) =>
          r.student_id === studentId &&
          (r.sessions?.session_number ?? 0) < session.session_number
      )
      .sort(
        (a, b) =>
          (b.sessions?.session_number ?? 0) - (a.sessions?.session_number ?? 0)
      );

    // (1) Lời văn buổi trước cho AI chống lặp — chỉ lấy buổi đã có câu nhận xét.
    const comments = mine
      .filter((r) => r.ai_generated_comment)
      .slice(0, MAX_PRIOR_COMMENTS)
      .reverse()
      .map((r) => `Buổi ${r.sessions?.session_number}: ${r.ai_generated_comment}`);
    priorCommentsByStudentId.set(studentId, comments);

    // (2) Điểm mạnh/cải thiện buổi trước để copy — bỏ buổi vắng / trống tích.
    const selections = mine
      .filter(
        (r) =>
          !r.is_absent && (r.strengths.length > 0 || r.improvements.length > 0)
      )
      .slice(0, MAX_PRIOR_SELECTIONS)
      .map((r) => ({
        sessionNumber: r.sessions?.session_number ?? 0,
        strengths: r.strengths,
        improvements: r.improvements,
      }));
    priorSelectionsByStudentId.set(studentId, selections);

    // (3) Toàn bộ lịch sử tất cả các buổi trước (1..N-1) để AI tổng kết buổi 5, 9, 14
    const chronological = [...mine].reverse();
    allPriorReviewsByStudentId.set(
      studentId,
      chronological.map((r) => ({
        session_number: r.sessions?.session_number ?? 0,
        session_title:
          r.sessions?.title ?? `Buổi ${r.sessions?.session_number ?? 0}`,
        session_content: r.sessions?.content ?? null,
        strengths: r.strengths,
        improvements: r.improvements,
        comment: r.ai_generated_comment,
        is_absent: Boolean(r.is_absent),
        is_makeup_done: Boolean(r.is_absent && r.is_makeup_done),
      }))
    );
  }

  // Buổi có thể ÁP SANG cả lớp: chỉ buổi đã tích chọn cho ít nhất 1 em
  // (bỏ buổi vắng/trống) — kèm hình thức buổi học để SessionForm lọc theo format đang chọn.
  const copySourceCounts = new Map<
    string,
    { sessionNumber: number; students: number; format: SessionFormat }
  >();
  for (const row of priorReviews) {
    if (row.is_absent) continue;
    if (
      row.strengths.length === 0 &&
      row.improvements.length === 0 &&
      !row.student_note?.trim() &&
      !row.grading_summary?.trim() &&
      !row.ai_generated_comment
    ) {
      continue;
    }
    const sessionRow = row.sessions;
    if (!sessionRow) continue;
    const bucket = copySourceCounts.get(sessionRow.id) ?? {
      sessionNumber: sessionRow.session_number,
      students: 0,
      format: resolveSessionFormat(sessionRow),
    };
    bucket.students += 1;
    copySourceCounts.set(sessionRow.id, bucket);
  }
  const copyFromSessions: CopyFromSession[] = [...copySourceCounts.entries()]
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.sessionNumber - a.sessionNumber);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button asChild variant="outline" size="sm" className="mb-3 cursor-pointer">
            <Link href={`/teacher/classes/${session.class_id}`}>
              ← Quay lại lớp {session.classes?.class_code}
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">
            Buổi {session.session_number}: {sessionTitle}
          </h1>
        </div>
        <SubstituteToggle
          sessionId={session.id}
          sessionNumber={session.session_number}
          isSubstitute={isSubstitute}
        />
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Nội dung buổi học</CardTitle>
        </CardHeader>
        <CardContent>
          <SessionForm
            session={{ ...session, is_final_presentation: isFinalPresentation }}
            copyFromSessions={copyFromSessions}
          />
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">
              Nhận xét học viên {isSubstitute ? "(Người dạy thay đã hoàn thành)" : `(${handledCount}/${students.length})`}
            </CardTitle>
            {isSubstitute && (
              <span className="inline-flex items-center rounded-full bg-emerald-600/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                ✓ Đã hoàn thành
              </span>
            )}
          </div>
          <CardDescription>
            {isSubstitute
              ? "Buổi học này có thầy (cô) khác dạy thay và đã được đánh dấu hoàn thành. Dữ liệu không đưa vào nhận xét hoặc tổng hợp của lớp."
              : isFinalPresentation
              ? "Buổi thuyết trình sản phẩm cuối khóa: Bấm 'AI tổng kết Buổi 14' để tổng hợp toàn khóa và chấm ĐNL / Demo Score."
              : session.is_periodic_test && isFinalSession
                ? "Buổi kiểm tra cuối khóa: Bấm 'AI tổng kết bài thi' để tổng hợp toàn khóa và chấm 9 tiêu chí Đánh Giá Năng Lực."
                : session.is_periodic_test
                  ? "Buổi kiểm tra định kỳ: Chọn quan sát làm bài rồi bấm 'AI đánh giá bài kiểm tra' để chấm Đánh Giá Năng Lực."
                  : session.is_project_period
                    ? "Giai đoạn làm sản phẩm cuối khóa: Điền quan sát tiến độ SPCK rồi bấm 'AI tạo nhận xét'."
                    : "Chọn điểm mạnh / cần cải thiện rồi bấm \"AI tạo nhận xét\"."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {isSubstitute ? (
            <div className="rounded-lg border border-dashed border-emerald-500/40 bg-emerald-50/50 p-6 text-center text-sm dark:bg-emerald-950/20">
              <span className="mb-1 block text-2xl">🧑‍🏫</span>
              <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                Buổi học do người khác dạy thay (Đã hoàn thành)
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Tiến độ lớp học đã được ghi nhận hoàn thành. Nếu muốn tự nhập nhận xét cho học viên buổi này, bạn có thể bấm nút &quot;Hủy dạy thay&quot; ở trên.
              </p>
            </div>
          ) : (
            <>
              {students.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Lớp chưa có học viên nào.
                </p>
              )}
              {options.length === 0 && students.length > 0 && (
                <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                  Chưa có danh mục nhận xét —{" "}
                  <Link href="/teacher/settings" className="text-primary underline">
                    vào Cài đặt để thêm
                  </Link>{" "}
                  các lựa chọn điểm mạnh / cần cải thiện.
                </p>
              )}
              {students.length > 0 && (
                <ReviewList
                  sessionId={session.id}
                  sessionNumber={session.session_number}
                  sessionTitle={sessionTitle}
                  sessionContent={session.content ?? ""}
                  sessionContext={session.review_context ?? ""}
                  isPeriodicTest={session.is_periodic_test}
                  isProjectPeriod={session.is_project_period}
                  isFinalPresentation={isFinalPresentation}
                  isFinalSession={isFinalSession}
                  classCode={session.classes?.class_code ?? ""}
                  courseName={session.classes?.courses?.name ?? ""}
                  students={students}
                  options={options}
                  reviewByStudentId={reviewByStudentId}
                  priorCommentsByStudentId={priorCommentsByStudentId}
                  priorSelectionsByStudentId={priorSelectionsByStudentId}
                  allPriorReviewsByStudentId={allPriorReviewsByStudentId}
                  projectsByStudentId={projectByStudentId}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">📱 Tin nhắn Zalo tổng hợp</CardTitle>
          <CardDescription>
            AI tổng hợp các nhận xét đã lưu của buổi này thành tin nhắn theo mẫu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ZaloPanel
            sessionId={session.id}
            sessionNumber={session.session_number}
            sessionFormat={currentSessionFormat}
            classCode={session.classes?.class_code ?? ""}
            courseName={session.classes?.courses?.name ?? ""}
            teacherName={profile.full_name}
            templates={templatesData ?? []}
          />
        </CardContent>
      </Card>
    </div>
  );
}
