import { NextResponse } from "next/server";

import { getAiConfig } from "@/lib/actions/api-key";
import { AiServiceError, callAiService } from "@/lib/ai-client";
import {
  buildLmsProductPayload,
  findLmsClassMatches,
  findStudentsByLmsName,
} from "@/lib/lms-product";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

/** How many project-period reviews the AI gets as background. */
const PRIOR_COMMENTS_MAX = 3;

interface StudentProductRequestBody {
  classCode?: unknown;
  studentName?: unknown;
  /** "product" = form fields only (fast); "comment" = AI teacher comment. */
  part?: unknown;
}

function fail(error: string, status = 200, authError?: string) {
  return NextResponse.json(
    { ok: false, error, ...(authError ? { authError } : {}) },
    { status }
  );
}

/**
 * Called by the LMS bridge extension from a signed-in CodeLuma tab. Read-only:
 * every query runs with the teacher's session, so RLS limits it to classes they
 * teach.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return fail(
      "Bạn chưa đăng nhập CodeLuma — hãy đăng nhập tài khoản Giáo viên rồi thử lại.",
      401,
      "unauthenticated"
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "teacher") {
    return fail(
      "Tab CodeLuma đang đăng nhập bằng tài khoản Học viên — hãy đổi sang tài khoản Giáo viên rồi thử lại.",
      403,
      "forbidden_role"
    );
  }

  let body: StudentProductRequestBody;
  try {
    body = (await request.json()) as StudentProductRequestBody;
  } catch {
    return fail("Dữ liệu yêu cầu không hợp lệ.", 400);
  }
  const classCode =
    typeof body?.classCode === "string" ? body.classCode.trim() : "";
  const studentName =
    typeof body?.studentName === "string" ? body.studentName.trim() : "";
  if (!classCode || !studentName) {
    return fail("Không đọc được mã lớp hoặc tên học viên trên LMS.", 400);
  }

  const { data: classes, error: classesError } = await supabase
    .from("classes")
    .select("id, class_code, courses(name)")
    .eq("teacher_id", user.id);
  if (classesError) {
    return fail("Không đọc được danh sách lớp trên CodeLuma. Hãy thử lại.");
  }
  const matchedClasses = findLmsClassMatches(classes ?? [], classCode);
  if (matchedClasses.length === 0) {
    return fail(`Không tìm thấy lớp ${classCode} trên CodeLuma.`);
  }
  if (matchedClasses.length > 1) {
    return fail(
      `Có ${matchedClasses.length} lớp trên CodeLuma cùng khớp mã ${classCode} — không tự chọn để tránh điền nhầm.`
    );
  }
  const klass = matchedClasses[0];

  const { data: enrollments, error: enrollmentsError } = await supabase
    .from("enrollments")
    .select("student_id, profiles(full_name)")
    .eq("class_id", klass.id);
  if (enrollmentsError) {
    return fail("Không đọc được danh sách học viên trên CodeLuma. Hãy thử lại.");
  }
  const students = findStudentsByLmsName(
    (enrollments ?? []).map((e) => ({
      id: e.student_id,
      full_name: e.profiles?.full_name ?? "",
    })),
    studentName
  );
  if (students.length === 0) {
    return fail(
      `Không tìm thấy học viên "${studentName}" trong lớp ${klass.class_code} trên CodeLuma.`
    );
  }
  if (students.length > 1) {
    return fail(
      `Lớp ${klass.class_code} có ${students.length} học viên trùng tên "${studentName}" — hãy điền tay để tránh nhầm em.`
    );
  }
  const student = students[0];

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select(
      "name, description, features, image_urls, repo_url, demo_url, extra_notes"
    )
    .eq("class_id", klass.id)
    .eq("student_id", student.id)
    .maybeSingle();
  if (projectError) {
    return fail("Không đọc được sản phẩm trên CodeLuma. Hãy thử lại.");
  }
  if (!project) {
    return fail(`${student.full_name} chưa nhập sản phẩm trên CodeLuma.`);
  }

  if (body.part !== "comment") {
    return NextResponse.json({
      ok: true,
      classCode: klass.class_code,
      studentName: student.full_name,
      product: buildLmsProductPayload(project),
    });
  }

  const aiConfig = await getAiConfig();
  if (!aiConfig.ok) {
    return fail(aiConfig.error);
  }

  // Background only, so a failed read must not block the comment.
  const { data: reviews, error: reviewsError } = await supabase
    .from("student_reviews")
    .select(
      "ai_generated_comment, sessions!inner(class_id, session_number, is_project_period)"
    )
    .eq("student_id", student.id)
    .eq("sessions.class_id", klass.id)
    .eq("sessions.is_project_period", true);
  if (reviewsError) {
    console.error("student-product: cannot read reviews", reviewsError.message);
  }
  const priorComments = (reviews ?? [])
    .sort((a, b) => a.sessions.session_number - b.sessions.session_number)
    .map((r) => r.ai_generated_comment?.trim() ?? "")
    .filter(Boolean)
    .slice(-PRIOR_COMMENTS_MAX);

  try {
    const data = await callAiService<{ comment: string }>(
      "/generate-product-comment",
      {
        api_key: aiConfig.api_key,
        provider: aiConfig.provider,
        project_name: project.name,
        description: project.description ?? "",
        features: project.features,
        course_name: klass.courses?.name ?? "",
        prior_comments: priorComments,
      }
    );
    return NextResponse.json({ ok: true, comment: data.comment });
  } catch (err) {
    return fail(
      err instanceof AiServiceError
        ? err.message
        : "Không kết nối được AI service (thử lại sau 30 giây nếu server vừa thức dậy)."
    );
  }
}
