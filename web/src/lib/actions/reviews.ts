"use server";

import { revalidatePath } from "next/cache";

import { academicLevelLabel } from "@/lib/academic-levels";
import { getAiConfig } from "@/lib/actions/api-key";
import { resolveDemoRubric } from "@/lib/demo-rubrics";
import { AiServiceError, callAiService } from "@/lib/ai-client";
import type { Json } from "@/lib/database.types";
import {
  FINAL_EVALUATION_FIELD,
  readFinalEvaluationFormValue,
} from "@/lib/final-evaluation-storage";
import {
  type FinalPresentationEvaluation,
  splitObservationsByPolarity,
} from "@/lib/presentation-evaluation";
import {
  encodeStudentNoteWithGradingSummaryFallback,
  mergeStudentNotes,
  type SessionReviewDraftsMap,
  splitStudentNoteAndGradingSummaryFallback,
} from "@/lib/review-drafts";
import type {
  ClarificationQuestionPayload,
  PersonalizedClarificationText,
} from "@/lib/review-clarifications";
import { isSubstituteSession } from "@/lib/session-substitute";
import { splitSpckNotesByPolarity } from "@/lib/spck-evaluation";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

function isMissingStudentNoteColumnError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("student_note") &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      msg.includes("does not exist") ||
      msg.includes("schema cache"))
  );
}

function isMissingGradingSummaryColumnError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("grading_summary") &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      msg.includes("does not exist") ||
      msg.includes("schema cache"))
  );
}

function isMissingFinalEvaluationColumnError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("final_evaluation") &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      msg.includes("does not exist") ||
      msg.includes("schema cache"))
  );
}

export async function saveReview(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const sessionId = String(formData.get("session_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");
  const isAbsent = formData.get("is_absent") === "true";
  // Học bù chỉ có nghĩa khi đã đánh vắng (khớp CHECK ở DB).
  const isMakeupDone = isAbsent && formData.get("is_makeup_done") === "true";

  if (!sessionId || !studentId) {
    return { error: "Thiếu thông tin buổi học / học viên." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  // Vắng mặt = không nhận xét: xóa sạch điểm mạnh/cải thiện để dữ liệu buổi
  // trước (nếu đổi từ có mặt sang vắng) không dính lại và không lọt vào tin
  // Zalo tổng hợp.
  const strengths = isAbsent ? [] : formData.getAll("strengths").map(String);
  const improvements = isAbsent
    ? []
    : formData.getAll("improvements").map(String);
  const aiComment = isAbsent
    ? ""
    : String(formData.get("ai_comment") ?? "").trim();
  const studentNote = isAbsent
    ? ""
    : String(formData.get("student_note") ?? "").trim();
  const gradingSummary = isAbsent
    ? ""
    : String(formData.get("grading_summary") ?? "").trim();
  const finalEvaluationField = readFinalEvaluationFormValue(
    formData.get(FINAL_EVALUATION_FIELD)
  );
  if (finalEvaluationField.kind === "invalid") {
    return { error: "Bảng đánh giá năng lực không hợp lệ, vui lòng tải lại trang." };
  }
  // Field vắng mặt trong form → KHÔNG đụng cột (upsert chỉ ghi cột được gửi).
  const finalEvaluationPayload: { final_evaluation?: Json | null } =
    finalEvaluationField.kind === "keep"
      ? {}
      : {
          final_evaluation:
            isAbsent || finalEvaluationField.kind === "clear"
              ? null
              : (finalEvaluationField.value as unknown as Json),
        };

  const basePayload = {
    session_id: sessionId,
    student_id: studentId,
    strengths,
    improvements,
    ai_generated_comment: aiComment || null,
    is_absent: isAbsent,
    is_makeup_done: isMakeupDone,
    created_by: user.id,
  };

  let finalEvaluationSaved = "final_evaluation" in finalEvaluationPayload;
  let { error } = await supabase.from("student_reviews").upsert(
    {
      ...basePayload,
      ...finalEvaluationPayload,
      student_note: studentNote || null,
      grading_summary: gradingSummary || null,
    },
    { onConflict: "session_id,student_id" }
  );
  if (isMissingFinalEvaluationColumnError(error)) {
    // DB live chưa áp migration 20261228000000_student_reviews_final_evaluation.sql:
    // lưu phần còn lại, bảng ĐNL tạm thời vẫn chỉ nằm ở localStorage.
    finalEvaluationSaved = false;
    const retry = await supabase.from("student_reviews").upsert(
      {
        ...basePayload,
        student_note: studentNote || null,
        grading_summary: gradingSummary || null,
      },
      { onConflict: "session_id,student_id" }
    );
    error = retry.error;
  }
  if (isMissingGradingSummaryColumnError(error)) {
    // Fallback 0-downtime: đóng gói kèm grading_summary vào student_note nếu DB live
    // chưa chạy migration 20261227000000_student_reviews_grading_summary.sql.
    finalEvaluationSaved = false;
    const retryWithFallback = await supabase.from("student_reviews").upsert(
      {
        ...basePayload,
        student_note: encodeStudentNoteWithGradingSummaryFallback(
          studentNote,
          gradingSummary
        ),
      },
      { onConflict: "session_id,student_id" }
    );
    error = retryWithFallback.error;
  }
  if (isMissingStudentNoteColumnError(error)) {
    // Graceful fallback nếu DB live chưa kịp áp migration thêm cột student_note.
    const retry = await supabase
      .from("student_reviews")
      .upsert(basePayload, { onConflict: "session_id,student_id" });
    error = retry.error;
  }
  if (error) {
    return { error: `Không lưu được nhận xét: ${error.message}` };
  }

  revalidatePath(`/teacher/sessions/${sessionId}`);
  return {
    success: isMakeupDone
      ? "Đã đánh dấu vắng — đã học bù."
      : isAbsent
        ? "Đã đánh dấu vắng mặt."
        : finalEvaluationSaved
          ? "Đã lưu nhận xét và bảng đánh giá năng lực."
          : "Đã lưu nhận xét.",
  };
}

/** Buổi trước gần nhất lấy làm ngữ cảnh chống lặp lời văn — khớp
 *  `MAX_PRIOR_COMMENTS` ở `sessions/[id]/page.tsx`. */
const MAX_PRIOR_COMMENTS = 3;

/** Gộp (union, bỏ trùng không phân biệt hoa/thường). GIỮ thứ tự hiện có trước,
 *  thứ copy sang nối vào sau — cùng luật với nút copy từng em ở review-editor. */
function mergeUnique(current: string[], incoming: string[]): string[] {
  const seen = new Set(current.map((s) => s.toLowerCase()));
  const merged = [...current];
  for (const item of incoming) {
    if (!seen.has(item.toLowerCase())) {
      seen.add(item.toLowerCase());
      merged.push(item);
    }
  }
  return merged;
}

interface ApplyRow {
  student_id: string;
  strengths: string[];
  improvements: string[];
  ai_generated_comment: string | null;
  is_absent: boolean;
  student_note?: string | null;
  grading_summary?: string | null;
}

export interface ApplyFromSessionResult {
  /** Số em được áp tích chọn (đã lưu DB). */
  applied: number;
  /** Số em AI viết được nhận xét. */
  generated: number;
  /** Số em AI KHÔNG viết được (thường là hết lượt Gemini) — để trống, GV đổi
   *  key rồi bấm "AI tạo nhận xét" ở từng em. */
  aiFailed: number;
  /** Ghi chú riêng sau khi gộp theo từng studentId (để client đồng bộ localStorage). */
  appliedStudentNotes?: Record<string, string>;
  /** Quan sát SPCK sau khi gộp theo từng studentId (khi là buổi làm đồ án). */
  appliedSpckNotes?: Record<string, string[]>;
  error?: string;
}

/**
 * Áp tích chọn của MỘT buổi trước sang TẤT CẢ học viên của buổi hiện tại, rồi
 * gọi AI viết nhận xét cho từng em (yêu cầu user 2026-08-06).
 *
 * Luật đã chốt:
 * - GỘP chứ không ghi đè: thứ GV đã tích ở buổi này (kể cả quan sát SPCK và ghi
 *   chú riêng chưa bấm Lưu từng em) được giữ nguyên, chỉ thêm mục mới từ buổi nguồn.
 * - Chỉ copy điểm mạnh / cần cải thiện / quan sát SPCK / ghi chú riêng. KHÔNG copy
 *   câu nhận xét gửi phụ huynh của buổi nguồn (nó nói về nội dung buổi đó, dán sang
 *   là sai bài). Xếp loại học lực KHÔNG cần copy nữa — từ 2026-08-28 nó tích 1 lần
 *   ở cấp LỚP (`enrollments.academic_level`), đã dùng chung cho mọi buổi sẵn rồi.
 * - Bỏ qua em đã đánh VẮNG ở buổi này, và em vắng/trống tích ở buổi nguồn.
 *
 * 🔴 LƯU TÍCH CHỌN TRƯỚC, gọi AI SAU — và mỗi em một lời gọi độc lập
 * (`allSettled`): hạn mức Gemini free chỉ 20 lượt/NGÀY tính theo Google Cloud
 * project, lớp đông là chắc chắn hết giữa chừng. Em nào lỗi thì BỎ TRỐNG câu
 * nhận xét, phần tích chọn vẫn còn nguyên — GV đổi key rồi bấm "AI tạo nhận
 * xét" ở từng em (user chốt vậy). Đừng đổi sang rollback-toàn-bộ khi 1 em lỗi.
 */
export async function applyReviewsFromSession(input: {
  sessionId: string;
  sourceSessionId: string;
  /** Bản nháp chưa bấm Lưu từng em ở buổi hiện tại (quan sát SPCK / kiểm tra / ghi chú riêng). */
  currentDrafts?: SessionReviewDraftsMap;
  /** Bản nháp dự phòng ở buổi nguồn (cho buổi chấm trước khi có cột DB `student_note`). */
  sourceDrafts?: SessionReviewDraftsMap;
}): Promise<ApplyFromSessionResult> {
  const empty = { applied: 0, generated: 0, aiFailed: 0 };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ...empty, error: "Phiên đăng nhập hết hạn." };
  }

  const { data: sessionData } = await supabase
    .from("sessions")
    .select(
      "id, class_id, session_number, title, content, review_context, is_periodic_test, is_project_period, classes(courses(name))"
    )
    .eq("id", input.sessionId)
    .single();
  if (!sessionData) {
    return { ...empty, error: "Không tìm thấy buổi học." };
  }

  // Buổi nguồn PHẢI cùng lớp — chặn dán nhận xét từ lớp khác sang (RLS cho GV
  // đọc mọi buổi mình dạy, nên phải tự kiểm ở đây).
  const { data: sourceSession } = await supabase
    .from("sessions")
    .select("id, class_id, session_number, review_context")
    .eq("id", input.sourceSessionId)
    .single();
  if (!sourceSession || sourceSession.class_id !== sessionData.class_id) {
    return { ...empty, error: "Buổi nguồn không thuộc lớp này." };
  }
  if (sourceSession.id === sessionData.id) {
    return { ...empty, error: "Không thể áp nhận xét từ chính buổi này." };
  }
  if (isSubstituteSession(sourceSession)) {
    return {
      ...empty,
      error: "Buổi nguồn là buổi có người dạy thay, không thể áp nhận xét.",
    };
  }

  const [
    { data: enrollments },
    sourceRowsRes,
    currentRowsRes,
    { data: priorRows },
    { data: projectsRows },
  ] = await Promise.all([
    supabase
      .from("enrollments")
      .select("profiles(id, full_name), academic_level")
      .eq("class_id", sessionData.class_id)
      .order("joined_at"),
    supabase
      .from("student_reviews")
      .select(
        "student_id, strengths, improvements, ai_generated_comment, is_absent, student_note, grading_summary"
      )
      .eq("session_id", input.sourceSessionId),
    supabase
      .from("student_reviews")
      .select(
        "student_id, strengths, improvements, ai_generated_comment, is_absent, student_note, grading_summary"
      )
      .eq("session_id", input.sessionId),
    // Lời văn các buổi TRƯỚC để AI không lặp cách diễn đạt.
    supabase
      .from("student_reviews")
      .select(
        "student_id, ai_generated_comment, sessions!inner(session_number, class_id, review_context)"
      )
      .eq("sessions.class_id", sessionData.class_id)
      .lt("sessions.session_number", sessionData.session_number)
      .not("ai_generated_comment", "is", null),
    supabase
      .from("projects")
      .select(
        "student_id, name, description, features, repo_url, demo_url, extra_notes, image_urls"
      )
      .eq("class_id", sessionData.class_id),
  ]);

  let sourceRows = sourceRowsRes.data as ApplyRow[] | null;
  let currentRows = currentRowsRes.data as ApplyRow[] | null;
  let sourceFetchErr = sourceRowsRes.error;
  let currentFetchErr = currentRowsRes.error;

  if (
    isMissingGradingSummaryColumnError(sourceFetchErr) ||
    isMissingGradingSummaryColumnError(currentFetchErr)
  ) {
    const [retrySource, retryCurrent] = await Promise.all([
      supabase
        .from("student_reviews")
        .select(
          "student_id, strengths, improvements, ai_generated_comment, is_absent, student_note"
        )
        .eq("session_id", input.sourceSessionId),
      supabase
        .from("student_reviews")
        .select(
          "student_id, strengths, improvements, ai_generated_comment, is_absent, student_note"
        )
        .eq("session_id", input.sessionId),
    ]);
    sourceRows = (retrySource.data ?? []) as ApplyRow[];
    currentRows = (retryCurrent.data ?? []) as ApplyRow[];
    sourceFetchErr = retrySource.error;
    currentFetchErr = retryCurrent.error;
  }

  if (
    isMissingStudentNoteColumnError(sourceFetchErr) ||
    isMissingStudentNoteColumnError(currentFetchErr)
  ) {
    const [fallbackSource, fallbackCurrent] = await Promise.all([
      supabase
        .from("student_reviews")
        .select(
          "student_id, strengths, improvements, ai_generated_comment, is_absent"
        )
        .eq("session_id", input.sourceSessionId),
      supabase
        .from("student_reviews")
        .select(
          "student_id, strengths, improvements, ai_generated_comment, is_absent"
        )
        .eq("session_id", input.sessionId),
    ]);
    sourceRows = (fallbackSource.data ?? []) as ApplyRow[];
    currentRows = (fallbackCurrent.data ?? []) as ApplyRow[];
  }

  const normalizeApplyRow = (row: ApplyRow): ApplyRow => {
    const split = splitStudentNoteAndGradingSummaryFallback(
      row.student_note,
      row.grading_summary
    );
    return {
      ...row,
      student_note: split.studentNote || null,
      grading_summary: split.gradingSummary || null,
    };
  };
  sourceRows = (sourceRows ?? []).map(normalizeApplyRow);
  currentRows = (currentRows ?? []).map(normalizeApplyRow);

  const students = ((enrollments ?? []) as unknown as {
    profiles: { id: string; full_name: string } | null;
    academic_level: string | null;
  }[])
    .filter((e) => e.profiles !== null)
    .map((e) => ({
      id: e.profiles!.id,
      full_name: e.profiles!.full_name,
      academic_level: e.academic_level,
    }));
  if (students.length === 0) {
    return { ...empty, error: "Lớp chưa có học viên nào." };
  }

  const sourceByStudent = new Map(
    (sourceRows ?? []).map((r) => [r.student_id, r])
  );
  const currentByStudent = new Map(
    (currentRows ?? []).map((r) => [r.student_id, r])
  );

  const priorCommentsByStudent = new Map<string, string[]>();
  for (const row of (priorRows ?? []) as unknown as {
    student_id: string;
    ai_generated_comment: string | null;
    sessions: { session_number: number; review_context?: string | null } | null;
  }[]) {
    if (isSubstituteSession(row.sessions)) continue;
    const list = priorCommentsByStudent.get(row.student_id) ?? [];
    list.push(
      `Buổi ${row.sessions?.session_number}: ${row.ai_generated_comment}`
    );
    priorCommentsByStudent.set(row.student_id, list);
  }

  const projectByStudent = new Map(
    ((projectsRows ?? []) as {
      student_id: string;
      name: string;
      description: string | null;
      features: string[] | null;
      repo_url: string | null;
      demo_url: string | null;
      extra_notes: string | null;
      image_urls: string[] | null;
    }[]).map((p) => [p.student_id, p])
  );

  // --- Bước 1: gộp tích chọn + quan sát SPCK + ghi chú riêng rồi lưu (không đụng Gemini) ---
  const toUpsert: {
    session_id: string;
    student_id: string;
    strengths: string[];
    improvements: string[];
    student_note: string | null;
    grading_summary: string | null;
    is_absent: boolean;
    created_by: string;
  }[] = [];
  const applied: {
    studentId: string;
    studentName: string;
    strengths: string[];
    improvements: string[];
    studentNote: string;
    academicLevel: string | null;
    hasComment: boolean;
  }[] = [];
  const appliedStudentNotes: Record<string, string> = {};
  const appliedSpckNotes: Record<string, string[]> = {};

  for (const student of students) {
    const current = currentByStudent.get(student.id) ?? null;
    if (current?.is_absent) continue; // đã đánh vắng buổi này — không nhận xét

    const source = sourceByStudent.get(student.id) ?? null;
    if (source?.is_absent) continue;

    const currentDraft = input.currentDrafts?.[student.id];
    const sourceDraft = input.sourceDrafts?.[student.id];

    let sourceStrengths = source?.strengths ?? [];
    let sourceImprovements = source?.improvements ?? [];
    if (sessionData.is_project_period && sourceDraft?.spckNotes?.length) {
      const split = splitSpckNotesByPolarity(sourceDraft.spckNotes);
      sourceStrengths = mergeUnique(sourceStrengths, split.strengths);
      sourceImprovements = mergeUnique(sourceImprovements, split.improvements);
    } else if (
      !sessionData.is_project_period &&
      sessionData.is_periodic_test &&
      sourceDraft?.observations?.length
    ) {
      const split = splitObservationsByPolarity(sourceDraft.observations);
      sourceStrengths = mergeUnique(sourceStrengths, split.strengths);
      sourceImprovements = mergeUnique(sourceImprovements, split.improvements);
    }
    const sourceStudentNote =
      (source?.student_note ?? "").trim() ||
      (sourceDraft?.studentNote ?? "").trim();

    if (
      sourceStrengths.length === 0 &&
      sourceImprovements.length === 0 &&
      !sourceStudentNote &&
      !source?.ai_generated_comment
    ) {
      continue;
    }

    let currentStrengths = current?.strengths ?? [];
    let currentImprovements = current?.improvements ?? [];
    if (sessionData.is_project_period && currentDraft?.spckNotes?.length) {
      const split = splitSpckNotesByPolarity(currentDraft.spckNotes);
      currentStrengths = mergeUnique(currentStrengths, split.strengths);
      currentImprovements = mergeUnique(currentImprovements, split.improvements);
    } else if (
      !sessionData.is_project_period &&
      sessionData.is_periodic_test &&
      currentDraft?.observations?.length
    ) {
      const split = splitObservationsByPolarity(currentDraft.observations);
      currentStrengths = mergeUnique(currentStrengths, split.strengths);
      currentImprovements = mergeUnique(currentImprovements, split.improvements);
    }
    const currentStudentNote =
      (currentDraft?.studentNote ?? "").trim() ||
      (current?.student_note ?? "").trim();
    const currentGradingSummary =
      (currentDraft?.gradingSummary ?? "").trim() ||
      (current?.grading_summary ?? "").trim();

    const strengths = mergeUnique(currentStrengths, sourceStrengths);
    const improvements = mergeUnique(currentImprovements, sourceImprovements);
    const studentNote = mergeStudentNotes(
      currentStudentNote,
      sourceStudentNote
    );

    if (studentNote) {
      appliedStudentNotes[student.id] = studentNote;
    }
    if (sessionData.is_project_period) {
      const spckMerged = mergeUnique(strengths, improvements);
      if (spckMerged.length > 0) {
        appliedSpckNotes[student.id] = spckMerged;
      }
    }

    toUpsert.push({
      session_id: input.sessionId,
      student_id: student.id,
      strengths,
      improvements,
      student_note: studentNote || null,
      grading_summary: currentGradingSummary || null,
      is_absent: false,
      created_by: user.id,
    });
    applied.push({
      studentId: student.id,
      studentName: student.full_name,
      strengths,
      improvements,
      studentNote,
      academicLevel: student.academic_level,
      hasComment: Boolean(current?.ai_generated_comment),
    });
  }

  if (toUpsert.length === 0) {
    return {
      ...empty,
      error: "Buổi nguồn chưa có nhận xét nào để áp sang (hoặc các em đã đánh vắng).",
    };
  }

  let { error: upsertError } = await supabase
    .from("student_reviews")
    .upsert(toUpsert, { onConflict: "session_id,student_id" });
  if (isMissingGradingSummaryColumnError(upsertError)) {
    const fallbackWithNote = toUpsert.map((row) => ({
      session_id: row.session_id,
      student_id: row.student_id,
      strengths: row.strengths,
      improvements: row.improvements,
      student_note: encodeStudentNoteWithGradingSummaryFallback(
        row.student_note,
        row.grading_summary
      ),
      is_absent: row.is_absent,
      created_by: row.created_by,
    }));
    const retryNote = await supabase
      .from("student_reviews")
      .upsert(fallbackWithNote, { onConflict: "session_id,student_id" });
    upsertError = retryNote.error;
  }
  if (isMissingStudentNoteColumnError(upsertError)) {
    const fallbackRows = toUpsert.map((row) => ({
      session_id: row.session_id,
      student_id: row.student_id,
      strengths: row.strengths,
      improvements: row.improvements,
      is_absent: row.is_absent,
      created_by: row.created_by,
    }));
    const retry = await supabase
      .from("student_reviews")
      .upsert(fallbackRows, { onConflict: "session_id,student_id" });
    upsertError = retry.error;
  }
  if (upsertError) {
    return { ...empty, error: `Không lưu được nhận xét: ${upsertError.message}` };
  }

  // --- Bước 2: gọi AI tạo nhận xét mới cho từng em (tích chọn đã an toàn trong DB) ---
  // User chốt 2026-10-13: khi bấm áp nhận xét là đồng nghĩa với việc AI tạo nhận xét mới
  // cho toàn bộ các em được áp theo ngữ cảnh buổi hiện tại, không giữ câu nhận xét cũ.
  const needComment = applied;
  const aiConfig = await getAiConfig();
  const sessionTitle =
    sessionData.title ?? `Buổi ${sessionData.session_number}`;

  const courseName =
    (
      sessionData as unknown as {
        classes: { courses: { name: string } | null } | null;
      }
    )?.classes?.courses?.name ?? "";

  // Chưa có OpenAI key (đang chọn OpenAI) → KHÔNG tự ý gọi bằng key khác, bỏ
  // qua bước AI nhưng tích chọn ở bước 1 vẫn đã lưu — báo rõ lý do trong `error`.
  let comments: { studentId: string; comment: string }[] = [];
  if (aiConfig.ok && needComment.length > 0) {
    const results = await Promise.allSettled(
      needComment.map(async (a) => {
        const proj = projectByStudent.get(a.studentId);
        const mergedNotes = mergeUnique(a.strengths, a.improvements);
        const data = await callAiService<{ comment: string }>("/generate-review", {
          api_key: aiConfig.api_key,
          provider: aiConfig.provider,
          student_name: a.studentName,
          session_title: sessionTitle,
          session_content: sessionData.content ?? "",
          strengths: sessionData.is_project_period ? [] : a.strengths,
          improvements: sessionData.is_project_period ? [] : a.improvements,
          course_name: courseName || null,
          session_number: sessionData.session_number,
          project_name: proj?.name || null,
          project_description: proj?.description || null,
          project_features: proj?.features ?? [],
          project_repo_url: proj?.repo_url || null,
          project_demo_url: proj?.demo_url || null,
          project_extra_notes: proj?.extra_notes || null,
          project_image_count: proj?.image_urls?.length ?? 0,
          session_context: sessionData.review_context || null,
          student_note: a.studentNote || null,
          is_periodic_test: sessionData.is_periodic_test,
          test_process_notes: sessionData.is_periodic_test ? mergedNotes : [],
          is_project_period: sessionData.is_project_period,
          project_progress_notes: sessionData.is_project_period
            ? mergedNotes
            : [],
          previous_comment: null,
          prior_comments: (priorCommentsByStudent.get(a.studentId) ?? []).slice(
            -MAX_PRIOR_COMMENTS
          ),
          academic_level: academicLevelLabel(a.academicLevel),
        });
        return { studentId: a.studentId, comment: data.comment };
      })
    );

    comments = results
      .filter(
        (r): r is PromiseFulfilledResult<{ studentId: string; comment: string }> =>
          r.status === "fulfilled" && Boolean(r.value.comment)
      )
      .map((r) => r.value);
  }

  // Ghi từng câu một: `upsert` hàng loạt sẽ ghi đè cả strengths/improvements
  // vừa lưu ở bước 1 bằng giá trị mặc định của cột nếu thiếu khóa.
  await Promise.allSettled(
    comments.map((c) =>
      supabase
        .from("student_reviews")
        .update({ ai_generated_comment: c.comment })
        .eq("session_id", input.sessionId)
        .eq("student_id", c.studentId)
    )
  );

  revalidatePath(`/teacher/sessions/${input.sessionId}`);
  return {
    applied: toUpsert.length,
    generated: comments.length,
    aiFailed: needComment.length - comments.length,
    appliedStudentNotes,
    appliedSpckNotes,
    ...(!aiConfig.ok && needComment.length > 0 ? { error: aiConfig.error } : {}),
  };
}

export interface StudentSummary {
  qua_trinh_hoc: string;
  diem_manh: string;
  diem_yeu: string;
  dinh_huong: string;
  kho_khan: string;
}

export interface StudentSummaryMeta {
  studentName: string;
  classCode: string;
  courseCode: string;
  courseName: string;
  teacherName: string;
  totalSessions: number;
  reviewedSessionsCount: number;
  attendedSessionsCount: number;
  makeupSessionsCount: number;
  absentUnexcusedCount: number;
  parentFriendly: boolean;
  generatedAtIso: string;
}

interface SummaryReviewRow {
  strengths: string[];
  improvements: string[];
  ai_generated_comment: string | null;
  is_absent?: boolean | null;
  is_makeup_done?: boolean | null;
  sessions: {
    session_number: number;
    title: string | null;
    review_context?: string | null;
    is_substitute?: boolean | null;
  } | null;
}

function isMissingMakeupColumnError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("is_makeup_done") &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      msg.includes("does not exist") ||
      msg.includes("schema cache"))
  );
}

/** Tổng hợp nhận xét 1 học viên từ TẤT CẢ buổi đã nhận xét trong lớp. */
export async function generateStudentSummary(input: {
  classId: string;
  studentId: string;
  parentFriendly?: boolean;
}): Promise<{
  summary?: StudentSummary;
  meta?: StudentSummaryMeta;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const [
    { data: student },
    { data: teacher },
    { data: cls },
    { data: sessionsData },
    reviewsResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", input.studentId)
      .single(),
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single(),
    supabase
      .from("classes")
      .select("class_code, total_sessions, courses(code, name)")
      .eq("id", input.classId)
      .single(),
    supabase
      .from("sessions")
      .select("session_number, review_context")
      .eq("class_id", input.classId),
    supabase
      .from("student_reviews")
      .select(
        "strengths, improvements, ai_generated_comment, is_absent, is_makeup_done, sessions!inner(session_number, title, class_id, review_context)"
      )
      .eq("student_id", input.studentId)
      .eq("sessions.class_id", input.classId),
  ]);

  let reviewsData = reviewsResult.data as unknown;
  if (reviewsResult.error && isMissingMakeupColumnError(reviewsResult.error)) {
    const fallback = await supabase
      .from("student_reviews")
      .select(
        "strengths, improvements, ai_generated_comment, is_absent, sessions!inner(session_number, title, class_id, review_context)"
      )
      .eq("student_id", input.studentId)
      .eq("sessions.class_id", input.classId);
    reviewsData = fallback.data as unknown;
  }

  const reviews = ((reviewsData as SummaryReviewRow[] | null) ?? []);
  const validReviews = reviews.filter((r) => !isSubstituteSession(r.sessions));
  if (validReviews.length === 0) {
    return {
      error:
        "Học viên này chưa có nhận xét buổi nào — hãy nhận xét trong các buổi học trước.",
    };
  }

  const aiConfig = await getAiConfig();
  if (!aiConfig.ok) {
    return { error: aiConfig.error };
  }

  const clsTyped = cls as unknown as {
    class_code: string;
    total_sessions: number | null;
    courses: { code: string; name: string } | null;
  } | null;

  const nonSubSessionsCount = (sessionsData ?? []).filter(
    (s) => !isSubstituteSession(s)
  ).length;
  const totalSessions =
    nonSubSessionsCount > 0
      ? nonSubSessionsCount
      : (clsTyped?.total_sessions ?? validReviews.length);

  const attendedSessionsCount = validReviews.filter((r) => !r.is_absent).length;
  const makeupSessionsCount = validReviews.filter((r) =>
    Boolean(r.is_absent && r.is_makeup_done)
  ).length;
  const absentUnexcusedCount = validReviews.filter((r) =>
    Boolean(r.is_absent && !r.is_makeup_done)
  ).length;
  const parentFriendly = Boolean(input.parentFriendly);

  const meta: StudentSummaryMeta = {
    studentName: student?.full_name ?? "Học viên",
    classCode: clsTyped?.class_code ?? "",
    courseCode: clsTyped?.courses?.code ?? "",
    courseName: clsTyped?.courses?.name ?? "",
    teacherName: teacher?.full_name ?? "",
    totalSessions,
    reviewedSessionsCount: validReviews.length,
    attendedSessionsCount,
    makeupSessionsCount,
    absentUnexcusedCount,
    parentFriendly,
    generatedAtIso: new Date().toISOString(),
  };

  try {
    const summary = await callAiService<StudentSummary>(
      "/generate-student-summary",
      {
        api_key: aiConfig.api_key,
        provider: aiConfig.provider,
        student_name: meta.studentName,
        class_code: meta.classCode,
        course_name: meta.courseName,
        total_sessions: meta.totalSessions,
        parent_friendly: parentFriendly,
        reviews: validReviews
          .map((r) => ({
            session_number: r.sessions?.session_number ?? 0,
            session_title: r.sessions?.title ?? "",
            strengths: r.strengths,
            improvements: r.improvements,
            comment: r.ai_generated_comment,
            is_absent: Boolean(r.is_absent),
            is_makeup_done: Boolean(r.is_absent && r.is_makeup_done),
          }))
          .sort((a, b) => a.session_number - b.session_number),
      }
    );
    return { summary, meta };
  } catch (err) {
    if (err instanceof AiServiceError) {
      return { error: err.message };
    }
    return { error: "Không kết nối được AI service (thử lại sau 30 giây nếu server vừa thức dậy)." };
  }
}

/** AI viết lại / nâng cấp riêng 1 mục nhận xét tổng hợp dựa trên ý nháp hoặc bản sửa của GV. */
export async function refineStudentSummarySection(input: {
  classId: string;
  studentId: string;
  sectionKey: keyof StudentSummary;
  draftText: string;
  parentFriendly?: boolean;
  reviewedSessionsCount?: number;
  totalSessions?: number;
  currentSummary?: Partial<StudentSummary>;
}): Promise<{ refinedText?: string; error?: string }> {
  const trimmedDraft = input.draftText.trim();
  if (!trimmedDraft) {
    return {
      error: "Hãy nhập ý chính hoặc nội dung cần AI viết lại ở mục này.",
    };
  }
  if (trimmedDraft.length > 4000) {
    return { error: "Nội dung bản nháp quá dài (tối đa 4.000 ký tự)." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const [{ data: student }, { data: cls }, aiConfig] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", input.studentId)
      .single(),
    supabase
      .from("classes")
      .select("class_code, total_sessions, courses(name)")
      .eq("id", input.classId)
      .single(),
    getAiConfig(),
  ]);

  if (!cls) {
    return { error: "Không tìm thấy thông tin lớp học." };
  }
  if (!aiConfig.ok) {
    return { error: aiConfig.error };
  }

  const clsTyped = cls as unknown as {
    class_code: string;
    total_sessions: number | null;
    courses: { name: string } | null;
  };

  try {
    const res = await callAiService<{ refined_text: string }>(
      "/refine-student-summary-section",
      {
        api_key: aiConfig.api_key,
        provider: aiConfig.provider,
        section_key: input.sectionKey,
        draft_text: trimmedDraft,
        student_name: student?.full_name ?? "Học viên",
        class_code: clsTyped.class_code ?? "",
        course_name: clsTyped.courses?.name ?? "",
        parent_friendly: Boolean(input.parentFriendly ?? true),
        reviewed_sessions_count: input.reviewedSessionsCount ?? 0,
        total_sessions: input.totalSessions ?? clsTyped.total_sessions ?? 0,
        current_summary: input.currentSummary ?? {},
      }
    );
    if (!res.refined_text?.trim()) {
      return { error: "AI chưa tạo được nội dung mới, vui lòng thử lại." };
    }
    return { refinedText: res.refined_text.trim() };
  } catch (err) {
    if (err instanceof AiServiceError) {
      return { error: err.message };
    }
    return {
      error:
        "Không kết nối được AI service (thử lại sau 30 giây nếu server vừa thức dậy).",
    };
  }
}

export interface GenerateReviewInput {
  studentName: string;
  sessionTitle: string;
  sessionContent: string;
  strengths: string[];
  improvements: string[];
  courseName?: string;
  sessionNumber?: number;
  projectName?: string;
  projectDescription?: string;
  projectFeatures?: string[];
  projectRepoUrl?: string;
  projectDemoUrl?: string;
  projectExtraNotes?: string;
  projectImageCount?: number;
  /** Bối cảnh buổi học GV gõ 1 lần cho cả buổi (VD: hôm nay kiểm tra) — chỉ để
   *  AI tham khảo, không phải nội dung nhận xét. */
  sessionContext?: string;
  /** Ghi chú riêng của GV về học viên này trong buổi học khi các ô tích chưa có
   *  (VD: em sốt nhẹ, tự làm tính năng mới, quên chuột...) — AI tham khảo để hiểu bối cảnh. */
  studentNote?: string;
  /** Buổi có kiểm tra định kỳ — tách nhận xét AI thành 2 phần (học tập / kiểm
   *  tra) thay vì viết chung một đoạn. */
  isPeriodicTest?: boolean;
  /** Quan sát của GV về quá trình làm bài kiểm tra của em — chỉ gửi khi
   *  `isPeriodicTest`, KHÔNG lưu lại (chọn lại mỗi lần tạo nhận xét). */
  testProcessNotes?: string[];
  /** Buổi có làm sản phẩm cuối khóa (SPCK, thường buổi 9-13) — GV tự đánh dấu,
   *  giống `isPeriodicTest`. */
  isProjectPeriod?: boolean;
  /** Quan sát của GV về quá trình làm SPCK — chỉ gửi khi `isProjectPeriod`,
   *  KHÔNG lưu lại (giống `testProcessNotes`). */
  projectProgressNotes?: string[];
  previousComment?: string;
  /** Nhận xét (đã lưu) của các buổi TRƯỚC của cùng học viên — giúp AI đổi
   *  cách diễn đạt, tránh lặp lời văn giữa các buổi. */
  priorComments?: string[];
  /** Nhãn tiếng Việt của mức xếp loại học lực (Giỏi/Khá/...) — chỉ để AI chỉnh
   *  độ sâu/giọng, không nêu thẳng cho phụ huynh. */
  academicLevel?: string;
}

/** Gọi ai-service sinh nhận xét — client gọi trực tiếp từ onClick. */
export async function generateAiReview(
  input: GenerateReviewInput
): Promise<{ comment?: string; error?: string }> {
  // Chặn gọi khi chưa đăng nhập (server action public endpoint).
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const aiConfig = await getAiConfig();
  if (!aiConfig.ok) {
    return { error: aiConfig.error };
  }

  try {
    const data = await callAiService<{ comment: string }>("/generate-review", {
      api_key: aiConfig.api_key,
      provider: aiConfig.provider,
      student_name: input.studentName,
      session_title: input.sessionTitle,
      session_content: input.sessionContent,
      strengths: input.strengths,
      improvements: input.improvements,
      course_name: input.courseName || null,
      session_number: input.sessionNumber ?? null,
      project_name: input.projectName || null,
      project_description: input.projectDescription || null,
      project_features: input.projectFeatures ?? [],
      project_repo_url: input.projectRepoUrl || null,
      project_demo_url: input.projectDemoUrl || null,
      project_extra_notes: input.projectExtraNotes || null,
      project_image_count: input.projectImageCount ?? 0,
      session_context: input.sessionContext || null,
      student_note: input.studentNote || null,
      is_periodic_test: input.isPeriodicTest ?? false,
      test_process_notes: input.testProcessNotes ?? [],
      is_project_period: input.isProjectPeriod ?? false,
      project_progress_notes: input.projectProgressNotes ?? [],
      previous_comment: input.previousComment || null,
      prior_comments: input.priorComments ?? [],
      academic_level: input.academicLevel || null,
    });
    return { comment: data.comment };
  } catch (err) {
    if (err instanceof AiServiceError) {
      return { error: err.message };
    }
    return { error: "Không kết nối được AI service (thử lại sau 30 giây nếu server vừa thức dậy)." };
  }
}

export interface PriorReviewHistoryItem {
  session_number: number;
  session_title: string;
  session_content?: string | null;
  strengths: string[];
  improvements: string[];
  comment?: string | null;
  is_absent?: boolean;
  is_makeup_done?: boolean;
}

export interface GenerateFinalPresentationReviewInput {
  studentName: string;
  classCode: string;
  courseName: string;
  academicLevel?: string;
  projectName?: string;
  projectDescription?: string;
  projectFeatures?: string[];
  projectRepoUrl?: string;
  projectDemoUrl?: string;
  projectExtraNotes?: string;
  projectImageCount?: number;
  presentationNotes?: string;
  gradingSummary?: string;
  priorReviews?: PriorReviewHistoryItem[];
  currentStrengths?: string[];
  currentImprovements?: string[];
  isExam?: boolean;
  isPeriodicExam?: boolean;
  sessionNumber?: number;
  sessionTitle?: string;
  sessionContent?: string;
  sessionContext?: string;
  teacherClarifications?: string[];
}

/** Gọi AI tổng kết toàn khóa học và đánh giá buổi thuyết trình hoặc bài kiểm tra định kỳ / cuối khóa. */
export async function generateFinalPresentationReview(
  input: GenerateFinalPresentationReviewInput
): Promise<{ evaluation?: FinalPresentationEvaluation; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const aiConfig = await getAiConfig();
  if (!aiConfig.ok) {
    return { error: aiConfig.error };
  }

  try {
    const data = await callAiService<FinalPresentationEvaluation>(
      "/generate-final-presentation-review",
      {
        api_key: aiConfig.api_key,
        provider: aiConfig.provider,
        student_name: input.studentName,
        class_code: input.classCode,
        course_name: input.courseName,
        academic_level: input.academicLevel || null,
        project_name: input.projectName || null,
        project_description: input.projectDescription || null,
        project_features: input.projectFeatures ?? [],
        project_repo_url: input.projectRepoUrl || null,
        project_demo_url: input.projectDemoUrl || null,
        project_extra_notes: input.projectExtraNotes || null,
        project_image_count: input.projectImageCount ?? 0,
        presentation_notes: input.presentationNotes || null,
        grading_summary: input.gradingSummary || null,
        prior_reviews: input.priorReviews ?? [],
        current_strengths: input.currentStrengths ?? [],
        current_improvements: input.currentImprovements ?? [],
        is_exam: Boolean(input.isExam),
        is_periodic_exam: Boolean(input.isPeriodicExam),
        session_number: input.sessionNumber ?? null,
        session_title: input.sessionTitle || null,
        session_content: input.sessionContent || null,
        session_context: input.sessionContext || null,
        teacher_clarifications: input.teacherClarifications ?? [],
        demo_rubric: (() => {
          const rubric = resolveDemoRubric({
            classCode: input.classCode,
            courseName: input.courseName,
          });
          return {
            area_name: rubric.areaName,
            kind: rubric.kind,
            max_scores: rubric.maxScores,
          };
        })(),
      }
    );
    return { evaluation: data };
  } catch (err) {
    if (err instanceof AiServiceError) {
      return { error: err.message };
    }
    return {
      error:
        "Không kết nối được AI service (thử lại sau 30 giây nếu server vừa thức dậy).",
    };
  }
}


export interface PersonalizeClarificationQuestionsInput {
  courseName?: string;
  isFinalPresentation: boolean;
  sessionNumber?: number | null;
  academicLevel?: string | null;
  observations: string[];
  gradingSummary?: string | null;
  projectName?: string | null;
  projectDescription?: string | null;
  priorHighlights: string[];
  questions: ClarificationQuestionPayload[];
}

const MAX_PERSONALIZE_SUMMARY_CHARS = 3000;
const MAX_PERSONALIZE_PROJECT_DESC_CHARS = 1000;

/**
 * AI viết lại lời các câu hỏi làm rõ cho sát từng học viên. Chỉ đổi chữ hiển
 * thị — câu nào được hỏi, đáp án và điểm vẫn theo luật trong
 * `review-clarifications.ts`. Lỗi thì UI giữ câu hỏi mặc định.
 */
export async function personalizeClarificationQuestions(
  input: PersonalizeClarificationQuestionsInput
): Promise<{ questions?: PersonalizedClarificationText[]; error?: string }> {
  if (input.questions.length === 0) {
    return { questions: [] };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const aiConfig = await getAiConfig();
  if (!aiConfig.ok) {
    return { error: aiConfig.error };
  }

  try {
    const res = await callAiService<{
      questions: { id: string; question: string; status_reason: string | null }[];
    }>("/personalize-clarification-questions", {
      api_key: aiConfig.api_key,
      provider: aiConfig.provider,
      course_name: input.courseName ?? "",
      is_final_presentation: input.isFinalPresentation,
      session_number: input.sessionNumber ?? null,
      academic_level: input.academicLevel || null,
      observations: input.observations.slice(0, 60),
      grading_summary:
        input.gradingSummary?.trim().slice(0, MAX_PERSONALIZE_SUMMARY_CHARS) ||
        null,
      project_name: input.projectName || null,
      project_description:
        input.projectDescription
          ?.trim()
          .slice(0, MAX_PERSONALIZE_PROJECT_DESC_CHARS) || null,
      prior_highlights: input.priorHighlights.slice(0, 12),
      questions: input.questions.slice(0, 7),
    });
    return {
      questions: (res.questions ?? []).map((q) => ({
        id: q.id,
        question: q.question,
        statusReason: q.status_reason ?? null,
      })),
    };
  } catch (err) {
    if (err instanceof AiServiceError) {
      return { error: err.message };
    }
    return {
      error:
        "Không kết nối được AI service (thử lại sau 30 giây nếu server vừa thức dậy).",
    };
  }
}
