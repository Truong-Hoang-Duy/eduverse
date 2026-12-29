"use server";

import { getAiConfig } from "@/lib/actions/api-key";
import { getSubstituteClass } from "@/lib/actions/substitute-classes";
import { AiServiceError, callAiService } from "@/lib/ai-client";
import { resolveSessionFormat } from "@/lib/session-format";
import { createClient } from "@/lib/supabase/server";
import { fillZaloTemplate } from "@/lib/zalo-template-fill";

interface ZaloSummaryParts {
  tom_tat: string;
  loi_nhan: string;
  /** Chỉ có ở buổi thuyết trình; ai-service bản cũ không trả field này. */
  gop_y?: string;
}

interface ReviewRow {
  strengths: string[];
  improvements: string[];
  ai_generated_comment: string | null;
  is_absent: boolean;
  profiles: { full_name: string } | null;
}

/** Tổng hợp tình hình lớp sau 1 buổi và ghép vào mẫu tin Zalo đã chọn. */
export async function generateZaloSummary(input: {
  sessionId: string;
  templateId: string;
  /** GV tick ô "văn phong mới" — lời nhận xét theo mạch quan sát lớp học. */
  narrativeStyle?: boolean;
}): Promise<{ message?: string; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const { data: session } = await supabase
    .from("sessions")
    .select(
      "class_id, title, content, review_context, session_number, is_periodic_test, is_project_period, classes(class_code)"
    )
    .eq("id", input.sessionId)
    .single();
  if (!session) {
    return { error: "Không tìm thấy buổi học." };
  }

  const [
    { data: template },
    { data: reviewsData },
    { data: enrollmentsData },
    { data: previousSession },
  ] = await Promise.all([
      supabase
        .from("zalo_templates")
        .select("template_text")
        .eq("id", input.templateId)
        .single(),
      supabase
        .from("student_reviews")
        .select(
          "strengths, improvements, ai_generated_comment, is_absent, profiles!student_reviews_student_id_fkey(full_name)"
        )
        .eq("session_id", input.sessionId),
      supabase
        .from("enrollments")
        .select("student_id")
        .eq("class_id", session.class_id),
      // Nội dung buổi liền trước — căn cứ cho câu "liên hệ kiến thức cũ" ở
      // văn phong mới, để AI không bịa "các em nhớ tốt kiến thức cũ".
      supabase
        .from("sessions")
        .select("content")
        .eq("class_id", session.class_id)
        .eq("session_number", session.session_number - 1)
        .maybeSingle(),
    ]);

  if (!template) {
    return { error: "Chưa chọn mẫu tin — tạo mẫu trong trang Cài đặt." };
  }

  // Loại học viên vắng mặt khỏi tin tổng hợp — buổi này em không học nên
  // không có gì để báo phụ huynh (yêu cầu user 2026-07-27).
  const allReviews = (reviewsData ?? []) as unknown as ReviewRow[];
  const reviews = allReviews.filter((r) => !r.is_absent);
  // Em chưa được nhận xét thì không rõ có mặt hay vắng → không khẳng định
  // chuyên cần (null), tránh AI khen "đi học đầy đủ" sai sự thật.
  const absentCount =
    allReviews.length >= (enrollmentsData ?? []).length
      ? allReviews.length - reviews.length
      : null;
  if (reviews.length === 0) {
    return {
      error:
        "Buổi này chưa có nhận xét học viên nào — hãy nhận xét trước khi tạo tin.",
    };
  }

  const classCode =
    (session as unknown as { classes: { class_code: string } | null }).classes
      ?.class_code ?? "";
  // Lớp chỉ có 1 học viên (dạy kèm 1-1) → prompt đổi sang nhận xét riêng em
  // đó thay vì khái quát chung cả lớp (yêu cầu user 2026-07-21).
  const isOneOnOne = (enrollmentsData ?? []).length === 1;

  const sessionFormat = resolveSessionFormat({
    session_number: session.session_number,
    is_periodic_test: session.is_periodic_test,
    is_project_period: session.is_project_period,
  });

  const aiConfig = await getAiConfig();
  if (!aiConfig.ok) {
    return { error: aiConfig.error };
  }

  const sessionLabel = session.title ?? `Buổi ${session.session_number}`;

  try {
    const data = await callAiService<ZaloSummaryParts>(
      "/generate-zalo-summary",
      {
        api_key: aiConfig.api_key,
        provider: aiConfig.provider,
        class_code: classCode,
        session_title: sessionLabel,
        session_content: session.content ?? "",
        session_format: sessionFormat,
        reviews: reviews.map((r) => ({
          student_name: r.profiles?.full_name ?? "Học viên",
          strengths: r.strengths,
          improvements: r.improvements,
          comment: r.ai_generated_comment,
        })),
        is_one_on_one: isOneOnOne,
        narrative_style: Boolean(input.narrativeStyle),
        absent_count: absentCount,
        session_context: session.review_context ?? "",
        previous_session_content: previousSession?.content ?? "",
      }
    );
    // Ghép vào mẫu bằng string replace THUẦN (không qua AI) — mẫu GV đã chọn
    // được giữ NGUYÊN VĂN (kể cả markup **/_ và khoảng trắng).
    const message = fillZaloTemplate(template.template_text, {
      classCode: classCode,
      sessionLabel,
      summary: data.tom_tat,
      comment: data.loi_nhan,
      feedback: data.gop_y,
    });
    return { message };
  } catch (err) {
    if (err instanceof AiServiceError) {
      return { error: `Lỗi AI: ${err.message}` };
    }
    return { error: "Lỗi hệ thống khi tạo tin nhắn Zalo" };
  }
}

/** Tổng hợp tình hình 1 buổi DẠY THAY và ghép vào mẫu tin Zalo đã chọn. */
export async function generateSubstituteZaloSummary(input: {
  substituteClassId: string;
  sessionId: string;
  templateId: string;
  narrativeStyle?: boolean;
}): Promise<{ message?: string; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const [cls, { data: template }] = await Promise.all([
    getSubstituteClass(input.substituteClassId, user.id),
    supabase
      .from("zalo_templates")
      .select("template_text")
      .eq("id", input.templateId)
      .eq("teacher_id", user.id)
      .maybeSingle(),
  ]);

  if (!cls) {
    return { error: "Không tìm thấy lớp dạy thay." };
  }
  const session = cls.sessions.find((s) => s.id === input.sessionId);
  if (!session) {
    return { error: "Không tìm thấy buổi dạy thay." };
  }
  if (!template) {
    return { error: "Chưa chọn mẫu tin — tạo mẫu trong trang Cài đặt." };
  }

  const reviews = cls.students
    .map((student) => {
      const rev = session.reviews[student.id];
      if (!rev || rev.is_absent) return null;
      if (
        rev.strengths.length === 0 &&
        rev.improvements.length === 0 &&
        !rev.ai_generated_comment
      ) {
        return null;
      }
      return {
        student_name: student.full_name,
        strengths: rev.strengths,
        improvements: rev.improvements,
        comment: rev.ai_generated_comment,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const sessionReviews = cls.students.map((student) => session.reviews[student.id]);
  const absentCount = sessionReviews.every(Boolean)
    ? sessionReviews.filter((rev) => rev?.is_absent).length
    : null;

  if (reviews.length === 0) {
    return {
      error:
        "Buổi dạy thay này chưa có nhận xét học viên nào — hãy lưu nhận xét trước khi tạo tin.",
    };
  }

  const aiConfig = await getAiConfig();
  if (!aiConfig.ok) {
    return { error: aiConfig.error };
  }

  const sessionFormat = resolveSessionFormat({
    session_number: session.sessionNumber,
    is_periodic_test: session.isPeriodicTest,
    is_project_period: session.isProjectPeriod,
    is_final_presentation: session.isFinalPresentation,
  });
  const sessionLabel = session.title ?? `Buổi ${session.sessionNumber}`;

  try {
    const data = await callAiService<ZaloSummaryParts>(
      "/generate-zalo-summary",
      {
        api_key: aiConfig.api_key,
        provider: aiConfig.provider,
        class_code: cls.classCode,
        session_title: sessionLabel,
        session_content: session.content ?? "",
        session_format: sessionFormat,
        reviews,
        is_one_on_one: cls.students.length === 1,
        narrative_style: Boolean(input.narrativeStyle),
        absent_count: absentCount,
        session_context: session.reviewContext ?? "",
        previous_session_content:
          cls.sessions.find((s) => s.sessionNumber === session.sessionNumber - 1)
            ?.content ?? "",
      }
    );
    const message = fillZaloTemplate(template.template_text, {
      classCode: cls.classCode,
      sessionLabel,
      summary: data.tom_tat,
      comment: data.loi_nhan,
      feedback: data.gop_y,
    });
    return { message };
  } catch (err) {
    if (err instanceof AiServiceError) {
      return { error: `Lỗi AI: ${err.message}` };
    }
    return { error: "Lỗi hệ thống khi tạo tin nhắn Zalo" };
  }
}

export async function generateSessionGreeting({
  classCode,
  courseName,
  teacherName,
}: {
  classCode: string;
  courseName: string;
  teacherName: string;
}) {
  const aiConfig = await getAiConfig();
  if (!aiConfig.ok) {
    return { error: aiConfig.error };
  }

  try {
    const data = await callAiService<{ greeting: string }>(
      "/generate-greeting",
      {
        api_key: aiConfig.api_key,
        provider: aiConfig.provider,
        class_code: classCode,
        course_name: courseName,
        teacher_name: teacherName,
      }
    );
    return { greeting: data.greeting };
  } catch (err) {
    if (err instanceof AiServiceError) {
      return { error: `Lỗi AI: ${err.message}` };
    }
    return { error: "Lỗi hệ thống khi tạo lời chào" };
  }
}
