import { NextResponse } from "next/server";

import {
  gradeFiles,
  type GradeInputFile,
  type GradingMode,
} from "@/lib/actions/grading";
import { sortCoursesByRoadmap } from "@/lib/course-sort";
import {
  looksEncrypted,
  unsupportedSubmissionReason,
  withSniffedExtension,
} from "@/lib/file-check";
import {
  cleanSubmissionAttachmentName,
  formatGradeForLmsSubmission,
  formatTargetTaskBadge,
  inferLmsTargetTask,
  matchLmsHomeworkAssignment,
  type LmsCatalogAssignment,
  type LmsCatalogCourse,
  type LmsHomeworkFetchedFile,
} from "@/lib/lms-homework-bridge";
import { GRADING_BUDGET } from "@/lib/submission-files";
import { createClient } from "@/lib/supabase/server";
import { unzipSubmission } from "@/lib/zip-submission";

export const maxDuration = 60;

interface GradeHomeworkRequestBody {
  assignmentId?: string;
  mode?: GradingMode;
  targetTask?: string;
  taskTitle?: string;
  totalTasks?: number;
  files?: LmsHomeworkFetchedFile[];
  autoMatch?: {
    classCode?: string;
    courseName?: string;
    courseShortName?: string;
    sessionNumber?: number | null;
    taskTitle?: string;
    totalTasks?: number;
  };
}

function decodeBase64HeadBytes(b64: string, maxChars = 768): Uint8Array {
  const slice = b64.slice(0, maxChars);
  const aligned = slice.slice(0, slice.length - (slice.length % 4));
  if (!aligned) return new Uint8Array(0);
  try {
    return new Uint8Array(Buffer.from(aligned, "base64"));
  } catch {
    return new Uint8Array(0);
  }
}

function unpackSubmissionFilesInRam(rawFiles: LmsHomeworkFetchedFile[]): {
  files?: GradeInputFile[];
  error?: string;
} {
  if (rawFiles.length === 0) {
    return { error: "Không có file bài nộp nào để chấm." };
  }

  const unpacked: GradeInputFile[] = [];

  for (const item of rawFiles) {
    if (!item || typeof item.contentB64 !== "string" || !item.contentB64) {
      continue;
    }
    const cleanName = withSniffedExtension(
      cleanSubmissionAttachmentName(item.name),
      item.mimeType || "",
      Buffer.from(item.contentB64, "base64")
    );
    const blockedReason = unsupportedSubmissionReason(cleanName);
    if (blockedReason) {
      return { error: blockedReason };
    }

    const head = decodeBase64HeadBytes(item.contentB64);
    if (head.length > 0 && looksEncrypted(head)) {
      return {
        error: `File "${cleanName}" của học viên đang bị phần mềm bảo mật (DLP) mã hóa từ lúc học viên nộp lên LMS nên không đọc được nội dung thật.`,
      };
    }

    if (/\.zip$/i.test(cleanName)) {
      const zipRes = unzipSubmission(
        item.contentB64,
        { keepImages: true, keepDocuments: true },
        GRADING_BUDGET
      );
      if (zipRes.error) {
        return { error: zipRes.error };
      }
      for (const entry of zipRes.entries ?? []) {
        unpacked.push({
          name: entry.name,
          mimeType: "",
          contentB64: Buffer.from(entry.data).toString("base64"),
          size: entry.data.length,
        });
      }
    } else {
      const byteSize =
        typeof item.size === "number" && item.size > 0
          ? item.size
          : Buffer.byteLength(item.contentB64, "base64");
      unpacked.push({
        name: cleanName,
        mimeType: item.mimeType || "",
        contentB64: item.contentB64,
        size: byteSize,
      });
    }
  }

  if (unpacked.length === 0) {
    return { error: "Không tìm thấy file bài làm hợp lệ sau khi giải nén." };
  }

  const limited = unpacked.slice(0, GRADING_BUDGET.maxFiles);
  const totalBytes = limited.reduce((sum, f) => sum + f.size, 0);
  if (totalBytes > GRADING_BUDGET.maxTotalBytes) {
    return {
      error: "Tổng dung lượng bài nộp vượt quá 6MB sau khi giải nén.",
    };
  }

  return { files: limited };
}

async function authenticateTeacherAndLoadCatalog() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      errorResponse: NextResponse.json(
        {
          ok: false,
          authError: "unauthenticated",
          error:
            "Bạn chưa đăng nhập CodeLuma — hãy đăng nhập tài khoản Giáo viên trên tab CodeLuma rồi bấm chấm lại.",
        },
        { status: 401 }
      ),
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "teacher") {
    return {
      errorResponse: NextResponse.json(
        {
          ok: false,
          authError: "forbidden_role",
          error:
            "Tab CodeLuma đang đăng nhập bằng tài khoản Học viên — hãy đổi sang tài khoản Giáo viên rồi bấm chấm lại.",
        },
        { status: 403 }
      ),
    };
  }

  const [{ data: coursesData }, { data: assignmentsData }] = await Promise.all([
    supabase.from("courses").select("id, code, name").order("code"),
    supabase
      .from("assignments")
      .select("id, course_id, session_number, title")
      .order("session_number"),
  ]);

  const courses = sortCoursesByRoadmap(
    (coursesData ?? []) as LmsCatalogCourse[]
  );
  const courseCodeById = new Map(courses.map((c) => [c.id, c.code]));
  const assignments: LmsCatalogAssignment[] = (
    (assignmentsData ?? []) as Array<{
      id: string;
      course_id: string;
      session_number: number;
      title: string;
    }>
  ).map((a) => ({
    id: a.id,
    courseId: a.course_id,
    courseCode: courseCodeById.get(a.course_id) ?? "",
    sessionNumber: a.session_number,
    title: a.title,
  }));

  return { courses, assignments };
}

/**
 * Trả danh mục Khóa học & Đề bài của giáo viên hiện tại (RLS `courses_teacher_all` & `assignments_teacher_all`).
 */
export async function GET() {
  const auth = await authenticateTeacherAndLoadCatalog();
  if (auth.errorResponse) {
    return auth.errorResponse;
  }
  return NextResponse.json({
    ok: true,
    catalog: {
      courses: auth.courses,
      assignments: auth.assignments,
    },
  });
}

/**
 * Chấm 1 bài tập trực tiếp từ Chrome Extension (cùng origin trên tab CodeLuma):
 * - Không phụ thuộc React `<Suspense>` hydration hay `requestAnimationFrame` ở tab nền.
 * - 0 ghi DB, 0 upload Storage — tái dùng nguyên vẹn pipeline `gradeFiles` + RLS.
 */
export async function POST(request: Request) {
  const auth = await authenticateTeacherAndLoadCatalog();
  if (auth.errorResponse) {
    return auth.errorResponse;
  }

  const { courses, assignments } = auth;

  let body: GradeHomeworkRequestBody;
  try {
    body = (await request.json()) as GradeHomeworkRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Dữ liệu yêu cầu chấm bài không hợp lệ." },
      { status: 400 }
    );
  }

  const reply = (payload: Record<string, unknown>, status = 200) =>
    NextResponse.json(
      {
        ...payload,
        catalog: { courses, assignments },
      },
      { status }
    );

  if (courses.length === 0 || assignments.length === 0) {
    return reply({
      ok: false,
      error:
        "CodeLuma chưa có đề bài nào — hãy tạo khóa học và đề bài trên trang Chấm bài trước.",
    });
  }

  let targetAssignmentId = (body.assignmentId ?? "").trim();
  let matchedCourseId = "";

  if (!targetAssignmentId && body.autoMatch) {
    const matched = matchLmsHomeworkAssignment({
      classCode: body.autoMatch.classCode ?? "",
      courseShortName: body.autoMatch.courseShortName,
      courseName: body.autoMatch.courseName,
      sessionNumber: body.autoMatch.sessionNumber ?? null,
      courses,
      assignments,
    });
    matchedCourseId = matched.courseId;
    targetAssignmentId = matched.assignmentId;
  }

  if (!targetAssignmentId) {
    const matchedCourse = courses.find((c) => c.id === matchedCourseId);
    const sessLabel = body.autoMatch?.sessionNumber
      ? `Buổi ${body.autoMatch.sessionNumber}`
      : "buổi này";
    return reply({
      ok: false,
      error: matchedCourse
        ? `Khóa ${matchedCourse.code} chưa có đề cho ${sessLabel} trên CodeLuma — hãy chọn đề buổi khác trong dropdown trên popup hoặc tạo đề mới.`
        : "Không tự khớp được Khóa/Đề bài — hãy chọn đề bài cụ thể trong dropdown trên popup.",
    });
  }

  const targetAssignment = assignments.find((a) => a.id === targetAssignmentId);
  if (!targetAssignment) {
    return reply({
      ok: false,
      error: "Không tìm thấy đề bài đã chọn trên CodeLuma.",
    });
  }

  const unpacked = unpackSubmissionFilesInRam(
    Array.isArray(body.files) ? body.files : []
  );
  if (unpacked.error || !unpacked.files) {
    return reply({
      ok: false,
      error: unpacked.error ?? "Không đọc được file bài nộp.",
    });
  }

  const validMode: GradingMode =
    body.mode === "quiz" || body.mode === "both" || body.mode === "practice"
      ? body.mode
      : "practice";

  const effectiveTargetTask =
    typeof body.targetTask === "string"
      ? body.targetTask.trim()
      : inferLmsTargetTask({
          taskTitle: body.taskTitle ?? body.autoMatch?.taskTitle,
          totalTasks: body.totalTasks ?? body.autoMatch?.totalTasks,
        });

  const gradeRes = await gradeFiles({
    assignmentId: targetAssignmentId,
    files: unpacked.files,
    mode: validMode,
    targetTask: effectiveTargetTask || undefined,
  });

  if (gradeRes.error || !gradeRes.grade) {
    return reply({
      ok: false,
      error: gradeRes.error ?? "AI không trả về kết quả chấm.",
    });
  }

  const formatted = formatGradeForLmsSubmission(gradeRes.grade);
  const taskBadge = formatTargetTaskBadge(effectiveTargetTask);
  return reply({
    ok: true,
    score: formatted.score,
    requestRedo: formatted.requestRedo,
    noteText: formatted.noteText,
    assignmentTitle: `[${targetAssignment.courseCode}] Buổi ${targetAssignment.sessionNumber} — ${targetAssignment.title}${taskBadge ? ` · ${taskBadge}` : ""}`,
  });
}
