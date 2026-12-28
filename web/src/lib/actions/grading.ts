"use server";

import { revalidatePath } from "next/cache";

import { getAiConfig } from "@/lib/actions/api-key";
import { AiServiceError, callAiService } from "@/lib/ai-client";
import {
  cleanInstructionsForDisplay,
  encodeInstructionsWithAttachments,
  extractAttachmentPaths,
  getDisplayFileName,
  isCheckpointAssignment,
} from "@/lib/assignment-utils";
import { buildSignedSpecShortPath } from "@/lib/checkpoint-data";
import { docxToText } from "@/lib/docx-text";
import { looksEncrypted } from "@/lib/file-check";
import { ipynbToText } from "@/lib/ipynb-text";
import { parseQuizAnswerKey } from "@/lib/quiz-answer-key";
import {
  ATTACHMENT_MAX_BYTES,
  buildAttachmentPath,
  isAttachmentPathOfCourse,
  PREVIEW_MAX_BYTES,
  readSpecHead,
  removeSpecFiles,
  sanitizeFileName,
  SPEC_BUCKET,
  SPEC_MAX_BYTES,
  trimToWholeLines,
} from "@/lib/spec-storage";
import {
  emptyTally,
  GRADING_BUDGET,
  type SkipTally,
} from "@/lib/submission-files";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { unzipSubmission } from "@/lib/zip-submission";

// ---------- Đề bài (assignments) — thứ DUY NHẤT được lưu ----------

/**
 * File đề đi qua chính action này chứ KHÔNG upload sẵn từ client lúc chọn file:
 * upload sớm thì đổi file, đóng popup giữa chừng hay tạo hụt đều bỏ lại file rác
 * trong bucket mà không ai xóa. Ở đây file chỉ lên Storage sau khi đã kiểm xong,
 * và tạo dòng hỏng thì dọn lại ngay.
 */
function isMissingQuizAnswerKeyColumn(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("quiz_answer_key") &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      msg.includes("does not exist") ||
      msg.includes("schema cache"))
  );
}

const QUIZ_KEY_COLUMN_MISSING_NOTE =
  " (Chưa lưu được đáp án trắc nghiệm: DB chưa áp migration 20261228010000_assignments_quiz_answer_key.sql.)";

/**
 * Ghi đáp án trắc nghiệm bằng một lệnh update RIÊNG sau khi lưu đề — đường
 * insert/update chính giữ nguyên, và DB chưa có cột thì chỉ mất đáp án (kèm
 * lời nhắc), không làm hỏng việc lưu đề.
 */
async function writeQuizAnswerKey(
  supabase: Awaited<ReturnType<typeof createClient>>,
  match: { id: string } | { courseId: string; sessionNumber: number },
  key: string | null
): Promise<{ note: string; error?: string }> {
  let query = supabase.from("assignments").update({ quiz_answer_key: key });
  query =
    "id" in match
      ? query.eq("id", match.id)
      : query
          .eq("course_id", match.courseId)
          .eq("session_number", match.sessionNumber);
  const { error } = await query;
  if (!error) return { note: "" };
  if (isMissingQuizAnswerKeyColumn(error)) {
    return { note: key ? QUIZ_KEY_COLUMN_MISSING_NOTE : "" };
  }
  return { note: "", error: `Không lưu được đáp án trắc nghiệm: ${error.message}` };
}

export async function createAssignment(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const courseId = String(formData.get("course_id") ?? "");
  const sessionNumber = Number(formData.get("session_number") ?? 0);
  const title = String(formData.get("title") ?? "").trim();
  const instructions = String(formData.get("instructions") ?? "").trim();
  const file = formData.get("spec_file");
  const attachmentFilesRaw = formData.getAll("attachment_files");
  const quizKey = parseQuizAnswerKey(String(formData.get("quiz_answer_key") ?? ""));

  if (!courseId || !sessionNumber || !title) {
    return { error: "Vui lòng chọn khóa, số buổi và nhập tiêu đề." };
  }
  if (!quizKey.ok) {
    return { error: quizKey.error };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Chưa chọn file đề bài." };
  }
  if (file.size > SPEC_MAX_BYTES) {
    return { error: "File đề nặng quá 8MB — hãy dùng file .txt/.md hoặc nén ảnh lại." };
  }
  // Word đời cũ trích chữ không ra — báo ngay lúc tạo đề, đừng để AI chấm mới lỗi.
  if (/\.(doc|xls|ppt)$/i.test(file.name)) {
    return {
      error: `File "${file.name}" là định dạng Office đời cũ, hệ thống không đọc được chữ. Hãy mở bằng Word rồi "Lưu thành" .docx (hoặc .pdf) và thử lại.`,
    };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (looksEncrypted(bytes)) {
    return {
      error: `File "${file.name}" đang bị phần mềm bảo mật của công ty mã hóa nên nội dung thật không đọc được — AI sẽ chấm sai. Hãy gõ đề vào Notepad, lưu thành .txt rồi thử lại.`,
    };
  }

  // Validate các file đính kèm/dữ liệu bổ sung (nếu có)
  const attachmentFiles = attachmentFilesRaw.filter(
    (f): f is File => f instanceof File && f.size > 0
  );

  for (const att of attachmentFiles) {
    if (att.size > SPEC_MAX_BYTES) {
      return {
        error: `File đính kèm "${att.name}" nặng quá 8MB — hãy nén lại hoặc giảm bớt dung lượng.`,
      };
    }
    if (/\.(doc|xls|ppt)$/i.test(att.name)) {
      return {
        error: `File đính kèm "${att.name}" là định dạng Office đời cũ, hệ thống không đọc được chữ. Hãy lưu lại dạng mới hơn và thử lại.`,
      };
    }
  }

  const supabase = await createClient();
  const path = `${courseId}/${Date.now()}-${sanitizeFileName(file.name)}`;
  const { error: uploadError } = await supabase.storage
    .from(SPEC_BUCKET)
    .upload(path, bytes, { contentType: file.type || "application/octet-stream" });
  if (uploadError) {
    return { error: `Upload file đề thất bại: ${uploadError.message}` };
  }

  // Upload các file đính kèm
  const uploadedAttPaths: string[] = [];
  for (const att of attachmentFiles) {
    const attBytes = new Uint8Array(await att.arrayBuffer());
    if (looksEncrypted(attBytes)) {
      await removeSpecFiles(supabase, [path, ...uploadedAttPaths]);
      return {
        error: `File đính kèm "${att.name}" đang bị phần mềm bảo mật mã hóa không thể đọc được nội dung.`,
      };
    }
    const attPath = `${courseId}/${Date.now()}-att-${sanitizeFileName(att.name)}`;
    const { error: attUploadError } = await supabase.storage
      .from(SPEC_BUCKET)
      .upload(attPath, attBytes, {
        contentType: att.type || "application/octet-stream",
      });
    if (attUploadError) {
      await removeSpecFiles(supabase, [path, ...uploadedAttPaths]);
      return {
        error: `Upload file đính kèm "${att.name}" thất bại: ${attUploadError.message}`,
      };
    }
    uploadedAttPaths.push(attPath);
  }

  // Lưu thông tin đề bài vào database (mã hóa metadata đính kèm vào instructions để tương thích 100%)
  const encodedInstructions = encodeInstructionsWithAttachments(
    instructions,
    uploadedAttPaths
  );

  const { error } = await supabase.from("assignments").insert({
    course_id: courseId,
    session_number: sessionNumber,
    title,
    spec_file_path: path,
    attachment_file_paths: uploadedAttPaths,
    instructions: encodedInstructions,
  });

  if (error) {
    // Nếu lỗi do cột attachment_file_paths chưa có trong DB (chưa chạy migration)
    if (
      error.message?.includes("attachment_file_paths") ||
      error.code === "42703"
    ) {
      const { error: fallbackError } = await supabase
        .from("assignments")
        .insert({
          course_id: courseId,
          session_number: sessionNumber,
          title,
          spec_file_path: path,
          instructions: encodedInstructions,
        });

      if (fallbackError) {
        await removeSpecFiles(supabase, [path, ...uploadedAttPaths]);
        if (fallbackError.code === "23505") {
          return {
            error: `Buổi ${sessionNumber} của khóa này đã có đề — mỗi buổi một đề.`,
          };
        }
        return { error: `Không tạo được đề: ${fallbackError.message}` };
      }
    } else {
      await removeSpecFiles(supabase, [path, ...uploadedAttPaths]);
      if (error.code === "23505") {
        return {
          error: `Buổi ${sessionNumber} của khóa này đã có đề — mỗi buổi một đề.`,
        };
      }
      return { error: `Không tạo được đề: ${error.message}` };
    }
  }

  let quizNote = "";
  if (quizKey.key) {
    const saved = await writeQuizAnswerKey(
      supabase,
      { courseId, sessionNumber },
      quizKey.key
    );
    if (saved.error) {
      revalidatePath("/teacher/assignments");
      return { error: `Đã tạo đề nhưng ${saved.error.charAt(0).toLowerCase()}${saved.error.slice(1)}` };
    }
    quizNote = saved.note;
  }

  revalidatePath("/teacher/assignments");
  return { success: `Đã tạo đề cho buổi ${sessionNumber}.${quizNote}` };
}

/** Chỉ đổi tiêu đề — không đụng file đề, số buổi, hay khóa học. */
export async function updateAssignmentTitle(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();

  if (!id || !title) {
    return { error: "Vui lòng nhập tiêu đề." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("assignments")
    .update({ title })
    .eq("id", id);
  if (error) {
    return { error: `Không đổi được tên đề: ${error.message}` };
  }

  revalidatePath("/teacher/assignments");
  return { success: "Đã đổi tên đề." };
}

/**
 * Chỉnh sửa đề bài: sửa tiêu đề và/hoặc sửa/xóa/thay thế file đề chính.
 * Nếu có file mới, file cũ trong Storage sẽ được tự động xóa sạch để giải phóng dung lượng.
 */
export async function updateAssignment(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const file = formData.get("spec_file");
  const removeFile = formData.get("remove_file") === "true";
  // Field vắng trong form (dialog cũ) → giữ nguyên đáp án đang lưu.
  const hasQuizKeyField = formData.has("quiz_answer_key");
  const quizKey = parseQuizAnswerKey(String(formData.get("quiz_answer_key") ?? ""));

  if (!id || !title) {
    return { error: "Vui lòng nhập tiêu đề." };
  }
  if (hasQuizKeyField && !quizKey.ok) {
    return { error: quizKey.error };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  // Đọc thông tin đề bài hiện tại để lấy course_id và spec_file_path cũ
  const { data: current, error: fetchError } = await supabase
    .from("assignments")
    .select("id, course_id, spec_file_path")
    .eq("id", id)
    .single();

  if (fetchError || !current) {
    return { error: "Không tìm thấy đề bài (hoặc không có quyền chỉnh sửa)." };
  }

  let newSpecPath: string | null = current.spec_file_path;
  const oldSpecPath = current.spec_file_path;
  let fileUploaded = false;

  const hasNewFile = file instanceof File && file.size > 0;

  if (hasNewFile) {
    if (file.size > SPEC_MAX_BYTES) {
      return {
        error:
          "File đề nặng quá 8MB — hãy dùng file .txt/.md hoặc nén ảnh lại.",
      };
    }
    if (/\.(doc|xls|ppt)$/i.test(file.name)) {
      return {
        error: `File "${file.name}" là định dạng Office đời cũ, hệ thống không đọc được chữ. Hãy mở bằng Word rồi "Lưu thành" .docx (hoặc .pdf) và thử lại.`,
      };
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (looksEncrypted(bytes)) {
      return {
        error: `File "${file.name}" đang bị phần mềm bảo mật của công ty mã hóa nên nội dung thật không đọc được — AI sẽ chấm sai.`,
      };
    }

    const path = `${current.course_id}/${Date.now()}-${sanitizeFileName(file.name)}`;
    const { error: uploadError } = await supabase.storage
      .from(SPEC_BUCKET)
      .upload(path, bytes, {
        contentType: file.type || "application/octet-stream",
      });

    if (uploadError) {
      return { error: `Upload file mới thất bại: ${uploadError.message}` };
    }

    newSpecPath = path;
    fileUploaded = true;
  } else if (removeFile) {
    newSpecPath = null;
  }

  // Cập nhật DB
  const updatePayload: { title: string; spec_file_path?: string | null } = {
    title,
  };
  if (hasNewFile || removeFile) {
    updatePayload.spec_file_path = newSpecPath;
  }

  const { error: updateError } = await supabase
    .from("assignments")
    .update(updatePayload)
    .eq("id", id);

  if (updateError) {
    if (fileUploaded && newSpecPath) {
      await removeSpecFiles(supabase, [newSpecPath]);
    }
    return { error: `Không thể cập nhật đề bài: ${updateError.message}` };
  }

  // Nếu đã thay file mới thành công và có file cũ, dọn sạch file cũ trong Storage
  if (hasNewFile && oldSpecPath && oldSpecPath !== newSpecPath) {
    await removeSpecFiles(supabase, [oldSpecPath]);
  } else if (removeFile && oldSpecPath) {
    await removeSpecFiles(supabase, [oldSpecPath]);
  }

  let quizNote = "";
  if (hasQuizKeyField && quizKey.ok) {
    const saved = await writeQuizAnswerKey(supabase, { id }, quizKey.key);
    if (saved.error) {
      revalidatePath("/teacher/assignments");
      return { error: saved.error };
    }
    quizNote = saved.note;
  }

  revalidatePath("/teacher/assignments");
  return { success: `Đã cập nhật đề bài thành công.${quizNote}` };
}

/**
 * Thay thế file đề bài chính trực tiếp từ dialog xem đề.
 * Tự động xóa file cũ trong Storage sau khi upload file mới.
 */
export async function replaceAssignmentSpecFile(
  assignmentId: string,
  formData: FormData
): Promise<ActionResult> {
  const file = formData.get("spec_file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Chưa chọn file đề bài mới." };
  }

  if (file.size > SPEC_MAX_BYTES) {
    return { error: "File đề nặng quá 8MB." };
  }

  if (/\.(doc|xls|ppt)$/i.test(file.name)) {
    return {
      error: `File "${file.name}" là định dạng Office đời cũ, hệ thống không đọc được chữ.`,
    };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (looksEncrypted(bytes)) {
    return {
      error: `File "${file.name}" đang bị phần mềm bảo mật mã hóa, không thể đọc được.`,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const { data: assignment, error: fetchErr } = await supabase
    .from("assignments")
    .select("id, course_id, spec_file_path")
    .eq("id", assignmentId)
    .single();

  if (fetchErr || !assignment) {
    return { error: "Không tìm thấy đề bài." };
  }

  const oldPath = assignment.spec_file_path;
  const newPath = `${assignment.course_id}/${Date.now()}-${sanitizeFileName(file.name)}`;

  const { error: uploadError } = await supabase.storage
    .from(SPEC_BUCKET)
    .upload(newPath, bytes, {
      contentType: file.type || "application/octet-stream",
    });

  if (uploadError) {
    return { error: `Upload file mới thất bại: ${uploadError.message}` };
  }

  const { error: updateError } = await supabase
    .from("assignments")
    .update({ spec_file_path: newPath })
    .eq("id", assignmentId);

  if (updateError) {
    await removeSpecFiles(supabase, [newPath]);
    return { error: `Không thể cập nhật đề bài: ${updateError.message}` };
  }

  if (oldPath && oldPath !== newPath) {
    await removeSpecFiles(supabase, [oldPath]);
  }

  revalidatePath("/teacher/assignments");
  return { success: `Đã thay thế file đề bằng "${file.name}".` };
}

/**
 * Xóa file đề chính hiện tại của đề bài và dọn sạch Storage.
 */
export async function removeAssignmentMainFile(
  assignmentId: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const { data: assignment, error: fetchErr } = await supabase
    .from("assignments")
    .select("id, spec_file_path")
    .eq("id", assignmentId)
    .single();

  if (fetchErr || !assignment) {
    return { error: "Không tìm thấy đề bài." };
  }

  const oldPath = assignment.spec_file_path;
  if (!oldPath) {
    return { error: "Đề bài này hiện không có file chính." };
  }

  const { error: updateError } = await supabase
    .from("assignments")
    .update({ spec_file_path: null })
    .eq("id", assignmentId);

  if (updateError) {
    return { error: `Không thể xóa file đề: ${updateError.message}` };
  }

  await removeSpecFiles(supabase, [oldPath]);
  revalidatePath("/teacher/assignments");
  return { success: "Đã xóa file đề bài chính." };
}

export async function deleteAssignment(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();

  // Đọc path TRƯỚC khi xóa dòng — xóa xong là không còn đường tìm lại file.
  const filesToDelete: string[] = [];
  const { data: assignment, error } = await supabase
    .from("assignments")
    .select("spec_file_path, instructions, attachment_file_paths")
    .eq("id", id)
    .single();

  if (!error && assignment) {
    if (assignment.spec_file_path) filesToDelete.push(assignment.spec_file_path);
    const attPaths = extractAttachmentPaths(
      assignment.instructions,
      assignment.attachment_file_paths
    );
    filesToDelete.push(...attPaths);
  } else {
    const { data: fallback } = await supabase
      .from("assignments")
      .select("spec_file_path, instructions")
      .eq("id", id)
      .single();
    if (fallback?.spec_file_path) filesToDelete.push(fallback.spec_file_path);
    if (fallback?.instructions) {
      filesToDelete.push(...extractAttachmentPaths(fallback.instructions, null));
    }
  }

  await supabase.from("assignments").delete().eq("id", id);
  if (filesToDelete.length > 0) {
    await removeSpecFiles(supabase, filesToDelete);
  }

  revalidatePath("/teacher/assignments");
}

interface AttachmentState {
  courseId: string;
  instructions: string | null;
  paths: string[];
}

/** Khóa học + danh sách tệp đính kèm hiện có của đề (RLS: GV của khóa). */
async function loadAttachmentState(
  supabase: Awaited<ReturnType<typeof createClient>>,
  assignmentId: string
): Promise<AttachmentState | null> {
  const { data: assignment, error } = await supabase
    .from("assignments")
    .select("course_id, instructions, attachment_file_paths")
    .eq("id", assignmentId)
    .single();
  if (!error && assignment) {
    return {
      courseId: assignment.course_id,
      instructions: assignment.instructions,
      paths: extractAttachmentPaths(
        assignment.instructions,
        assignment.attachment_file_paths
      ),
    };
  }
  // Fallback khi cột attachment_file_paths chưa có trong DB.
  const { data: fallback } = await supabase
    .from("assignments")
    .select("course_id, instructions")
    .eq("id", assignmentId)
    .single();
  if (!fallback) return null;
  return {
    courseId: fallback.course_id,
    instructions: fallback.instructions,
    paths: extractAttachmentPaths(fallback.instructions, null),
  };
}

export interface AttachmentUploadSlot {
  name: string;
  path: string;
}

/**
 * Bước 1/3 đính kèm tệp: kiểm tra và CẤP path cho từng file.
 *
 * Tệp đính kèm KHÔNG đi qua Server Action: Vercel chặn body > 4.5MB (file dữ
 * liệu 100MB từng làm sập cả trang). Trình duyệt upload thẳng lên Storage bằng
 * phiên của GV (policy `storage_teacher_all`) theo path do server cấp ở đây,
 * rồi gọi `finalizeAttachmentUploads`.
 */
export async function prepareAttachmentUploads(
  assignmentId: string,
  files: Array<{ name: string; size: number }>
): Promise<{ error?: string; slots?: AttachmentUploadSlot[] }> {
  if (files.length === 0) {
    return { error: "Vui lòng chọn ít nhất một file để đính kèm." };
  }
  for (const f of files) {
    if (f.size <= 0) {
      return { error: `File "${f.name}" rỗng (0 byte).` };
    }
    if (f.size > ATTACHMENT_MAX_BYTES) {
      const mb = (f.size / 1024 / 1024).toFixed(0);
      return {
        error: `File "${f.name}" nặng ${mb}MB, vượt giới hạn 50MB mỗi file. Hãy nén thành .zip (CSV thường nhỏ đi 5–10 lần) rồi tải lên lại.`,
      };
    }
    if (/\.(doc|xls|ppt)$/i.test(f.name)) {
      return {
        error: `File "${f.name}" là định dạng Office đời cũ, hệ thống không đọc được chữ.`,
      };
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const state = await loadAttachmentState(supabase, assignmentId);
  if (!state) {
    return { error: "Không tìm thấy đề bài." };
  }

  const now = Date.now();
  return {
    slots: files.map((f, i) => ({
      name: f.name,
      path: buildAttachmentPath(state.courseId, f.name, i, now),
    })),
  };
}

/**
 * Bước 2/3: ghi các tệp trình duyệt ĐÃ upload xong vào đề. Chỉ nhận path đúng
 * định dạng của khóa này và thật sự có trên Storage.
 */
export async function finalizeAttachmentUploads(
  assignmentId: string,
  paths: string[]
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const state = await loadAttachmentState(supabase, assignmentId);
  if (!state) {
    return { error: "Không tìm thấy đề bài." };
  }

  const newPaths = [...new Set(paths)].filter((p) => !state.paths.includes(p));
  if (newPaths.some((p) => !isAttachmentPathOfCourse(p, state.courseId))) {
    return { error: "Đường dẫn tệp đính kèm không hợp lệ." };
  }
  if (newPaths.length === 0) {
    return { error: "Không có tệp mới nào để đính kèm." };
  }

  const missing: string[] = [];
  for (const p of newPaths) {
    const fileName = p.slice(state.courseId.length + 1);
    const { data: listed, error: listErr } = await supabase.storage
      .from(SPEC_BUCKET)
      .list(state.courseId, { limit: 10, search: fileName });
    if (listErr) {
      return { error: `Không kiểm tra được tệp vừa tải lên: ${listErr.message}` };
    }
    if (!(listed ?? []).some((o) => o.name === fileName)) missing.push(p);
  }
  if (missing.length > 0) {
    await removeSpecFiles(supabase, newPaths);
    return {
      error: "Tệp chưa tải lên xong — hãy thử tải lên lại.",
    };
  }

  const allPaths = [...state.paths, ...newPaths];
  const updatedInstructions = encodeInstructionsWithAttachments(
    state.instructions,
    allPaths
  );

  const { error: updateErr } = await supabase
    .from("assignments")
    .update({
      attachment_file_paths: allPaths,
      instructions: updatedInstructions,
    })
    .eq("id", assignmentId);

  if (updateErr) {
    // Fallback nếu cột attachment_file_paths chưa có trong DB
    const { error: fbUpdateErr } = await supabase
      .from("assignments")
      .update({ instructions: updatedInstructions })
      .eq("id", assignmentId);

    if (fbUpdateErr) {
      await removeSpecFiles(supabase, newPaths);
      return { error: `Không thể cập nhật đề bài: ${fbUpdateErr.message}` };
    }
  }

  revalidatePath("/teacher/assignments");
  return {
    success: `Đã đính kèm thêm ${newPaths.length} tệp dữ liệu vào đề bài.`,
  };
}

/**
 * Bước 3/3 (chỉ khi lỗi): xóa các file trình duyệt đã upload nhưng chưa được
 * ghi vào đề — không để file mồ côi trong bucket. Không bao giờ xóa tệp đang
 * thuộc đề.
 */
export async function discardAttachmentUploads(
  assignmentId: string,
  paths: string[]
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const state = await loadAttachmentState(supabase, assignmentId);
  if (!state) {
    return { error: "Không tìm thấy đề bài." };
  }

  const orphans = paths.filter(
    (p) =>
      isAttachmentPathOfCourse(p, state.courseId) && !state.paths.includes(p)
  );
  await removeSpecFiles(supabase, orphans);
  return { success: "Đã dọn tệp tải lên dở." };
}

/**
 * Xóa một file đính kèm khỏi đề bài và dọn sạch Storage.
 */
export async function removeAssignmentAttachment(
  assignmentId: string,
  filePath: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  let currentInstructions: string | null = null;
  let currentAttPaths: string[] | null = null;

  const { data: assignment, error: fetchErr } = await supabase
    .from("assignments")
    .select("instructions, attachment_file_paths")
    .eq("id", assignmentId)
    .single();

  if (!fetchErr && assignment) {
    currentInstructions = assignment.instructions;
    currentAttPaths = assignment.attachment_file_paths;
  } else {
    const { data: fallback, error: fbErr } = await supabase
      .from("assignments")
      .select("instructions")
      .eq("id", assignmentId)
      .single();
    if (fbErr || !fallback) {
      return { error: "Không tìm thấy đề bài." };
    }
    currentInstructions = fallback.instructions;
    currentAttPaths = null;
  }

  const existingPaths = extractAttachmentPaths(
    currentInstructions,
    currentAttPaths
  );
  const remainingPaths = existingPaths.filter((p) => p !== filePath);
  const updatedInstructions = encodeInstructionsWithAttachments(
    currentInstructions,
    remainingPaths
  );

  const { error: updateErr } = await supabase
    .from("assignments")
    .update({
      attachment_file_paths: remainingPaths,
      instructions: updatedInstructions,
    })
    .eq("id", assignmentId);

  if (updateErr) {
    await supabase
      .from("assignments")
      .update({
        instructions: updatedInstructions,
      })
      .eq("id", assignmentId);
  }

  // Dọn dẹp file trong Storage
  await removeSpecFiles(supabase, [filePath]);

  revalidatePath("/teacher/assignments");
  return { success: "Đã xóa tệp dữ liệu khỏi đề bài." };
}

/** Đuôi file mở ra đọc thẳng dạng chữ; còn lại xem bằng link ký (ảnh/PDF/tải về). */
const TEXT_EXTENSIONS = [
  "txt", "md", "markdown", "json", "csv", "sql", "ipynb",
  "js", "jsx", "ts", "tsx", "py", "java", "c", "cpp", "cs", "html", "css",
];

export interface AssignmentSpecFile {
  path: string;
  fileName: string;
  isMain: boolean;
  kind: "text" | "image" | "pdf" | "download";
  content?: string;
  /** Có khi `content` chỉ là PHẦN ĐẦU của file lớn: kích thước thật (byte). */
  totalBytes?: number;
  url?: string;
  shortPath?: string;
}

export type AssignmentSpec =
  | {
      kind: "text";
      fileName: string;
      content: string;
      url?: string;
      shortPath?: string;
    }
  | {
      kind: "image" | "pdf" | "download";
      fileName: string;
      url: string;
      shortPath?: string;
    };

async function loadSpecFile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  path: string,
  isMain: boolean
): Promise<{ file?: AssignmentSpecFile; error?: string }> {
  const fileName = getDisplayFileName(path);
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";

  // Tạo signed URL có thời hạn 1 năm (31,536,000s) cho mọi file để GV có thể copy gửi học viên lâu dài
  const { data: signed } = await supabase.storage
    .from(SPEC_BUCKET)
    .createSignedUrl(path, 31536000);
  const downloadUrl = signed?.signedUrl;

  if (TEXT_EXTENSIONS.includes(ext)) {
    const head = await readSpecHead(supabase, path, PREVIEW_MAX_BYTES);
    // Notebook cắt dở không còn là JSON hợp lệ → để dạng tải về.
    if (head && !(head.truncated && ext === "ipynb")) {
      if (looksEncrypted(head.bytes)) {
        return {
          error: `File "${fileName}" bị phần mềm bảo mật mã hóa nên không đọc được nội dung thật.`,
        };
      }
      const decoded = new TextDecoder().decode(head.bytes);
      const content =
        ext === "ipynb"
          ? ipynbToText(decoded)
          : head.truncated
            ? trimToWholeLines(decoded)
            : decoded;
      return {
        file: {
          path,
          fileName,
          isMain,
          kind: "text",
          content,
          totalBytes: head.truncated ? head.totalBytes : undefined,
          url: downloadUrl,
        },
      };
    }
  }

  if (ext === "docx") {
    const head = await readSpecHead(supabase, path, SPEC_MAX_BYTES);
    if (head && !head.truncated) {
      if (looksEncrypted(head.bytes)) {
        return {
          error: `File "${fileName}" bị phần mềm bảo mật mã hóa nên không đọc được nội dung thật.`,
        };
      }
      const text = docxToText(head.bytes);
      if (text) {
        return {
          file: {
            path,
            fileName,
            isMain,
            kind: "text",
            content: text,
            url: downloadUrl,
          },
        };
      }
    }
  }

  const isImg = /^(png|jpe?g|gif|webp|svg)$/i.test(ext);
  const kind: AssignmentSpecFile["kind"] =
    ext === "pdf" ? "pdf" : isImg ? "image" : "download";

  return {
    file: {
      path,
      fileName,
      isMain,
      kind,
      url: downloadUrl,
    },
  };
}

/**
 * Đọc file đề và các file dữ liệu đính kèm đã lưu để GV xem lại trên giao diện.
 * Trả về file đề chính (`spec`) và đầy đủ danh sách tất cả file (`files`) để xem và tải về.
 */
export async function getAssignmentSpec(
  assignmentId: string
): Promise<{
  spec?: AssignmentSpec;
  files?: AssignmentSpecFile[];
  assignmentShortPath?: string;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  // RLS (assignments_teacher_all): GV của khóa khác không thấy dòng nào.
  let assignment: {
    session_number: number;
    title: string;
    spec_file_path: string | null;
    instructions: string | null;
    attachment_file_paths?: string[] | null;
    courses?: { code?: string | null } | Array<{ code?: string | null }> | null;
  } | null = null;

  const { data, error } = await supabase
    .from("assignments")
    .select(
      "session_number, title, spec_file_path, instructions, attachment_file_paths, courses(code)"
    )
    .eq("id", assignmentId)
    .single();

  if (error || !data) {
    const { data: fallback, error: fallbackError } = await supabase
      .from("assignments")
      .select(
        "session_number, title, spec_file_path, instructions, courses(code)"
      )
      .eq("id", assignmentId)
      .single();
    if (fallbackError || !fallback) {
      return {
        error:
          "Không tìm thấy đề bài này (hoặc đề thuộc khóa của giáo viên khác).",
      };
    }
    assignment = fallback;
  } else {
    assignment = data;
  }

  if (!assignment.spec_file_path) {
    return { error: "Đề bài này chưa có file đính kèm." };
  }

  const courseRow = Array.isArray(assignment.courses)
    ? assignment.courses[0]
    : assignment.courses;
  const courseCode = courseRow?.code ?? "";
  const isCheckpoint = isCheckpointAssignment(assignment.title);
  const assignmentShortPath = buildSignedSpecShortPath({
    assignmentId,
    courseCode,
    sessionNumber: assignment.session_number,
    isCheckpoint,
  });

  const attachmentPaths = extractAttachmentPaths(
    assignment.instructions,
    assignment.attachment_file_paths
  );

  const pathsToLoad = [
    {
      path: assignment.spec_file_path,
      isMain: true,
      shortPath:
        attachmentPaths.length === 0
          ? assignmentShortPath
          : buildSignedSpecShortPath({
              assignmentId,
              courseCode,
              sessionNumber: assignment.session_number,
              isCheckpoint,
              fileIndex: 0,
            }),
    },
    ...attachmentPaths.map((p, idx) => ({
      path: p,
      isMain: false,
      shortPath: buildSignedSpecShortPath({
        assignmentId,
        courseCode,
        sessionNumber: assignment.session_number,
        isCheckpoint,
        fileIndex: idx + 1,
      }),
    })),
  ];

  const files: AssignmentSpecFile[] = [];
  for (const item of pathsToLoad) {
    const res = await loadSpecFile(supabase, item.path, item.isMain);
    if (res.error && item.isMain) {
      return { error: res.error };
    }
    if (res.file) {
      files.push({
        ...res.file,
        shortPath: item.shortPath,
      });
    }
  }

  if (files.length === 0) {
    return { error: "Không tải được file đề bài." };
  }

  const mainFile = files.find((f) => f.isMain) ?? files[0];
  const spec: AssignmentSpec =
    mainFile.kind === "text"
      ? {
          kind: "text",
          fileName: mainFile.fileName,
          content: mainFile.content ?? "",
          url: mainFile.url,
          shortPath: mainFile.shortPath,
        }
      : {
          kind: mainFile.kind,
          fileName: mainFile.fileName,
          url: mainFile.url ?? "",
          shortPath: mainFile.shortPath,
        };

  return { spec, files, assignmentShortPath };
}

// ---------- Chấm bài — KHÔNG lưu gì, chỉ trả kết quả để copy ----------

export interface GradeInputFile {
  /** Đường dẫn tương đối nếu lấy từ thư mục/zip ("js/app.js"), để AI thấy bố cục. */
  name: string;
  mimeType: string;
  contentB64: string;
  /** Số byte gốc (không phải độ dài base64) — dùng để guard ngân sách. */
  size: number;
}

/** Buổi 5/9 (lâu lâu 14) có cả lý thuyết trắc nghiệm lẫn thực hành. */
export type GradingMode = "quiz" | "practice" | "both";

export interface QuizAnswer {
  cau: number;
  dung: boolean;
  /** Rỗng khi em bỏ trống câu đó. */
  em_chon: string;
  dap_an_dung: string;
  /** Một câu ngắn vì sao sai — chỉ có ở câu sai. */
  giai_thich: string;
}

export interface QuizResult {
  tong_so: number;
  so_dung: number;
  cau_hoi: QuizAnswer[];
}

/**
 * Hai phần chấm TÁCH BẠCH (user chốt 2026-07-31): đúng hết trắc nghiệm mà code
 * sai thì một điểm gộp sẽ che mất vấn đề.
 *
 * `score`/`bullets` là phần THỰC HÀNH — null/rỗng khi chỉ chấm trắc nghiệm.
 * `quiz` null khi chỉ chấm thực hành. ai-service tự dọn theo `mode` GV chọn.
 */
export interface GradeResult {
  score: number | null;
  bullets: string[];
  quiz: QuizResult | null;
  /** Chấm cả hai phần nhưng bài nộp KHÔNG có phần thực hành → `score` null (không phải 0). */
  practice_missing?: boolean;
  /** Chấm trắc nghiệm nhưng không tìm thấy bài làm trắc nghiệm → `quiz` null. */
  quiz_missing?: boolean;
}

/**
 * Giải nén .zip bài làm cho tab bài tập hàng ngày.
 *
 * Khác đường sản phẩm cuối khóa ở chỗ GIỮ nhị phân (ảnh chụp code, PDF scan,
 * Word) nên trả base64 chứ không trả chữ. File KHÔNG được lưu ở đâu — bytes chỉ
 * nằm trong RAM của request này.
 */
export async function extractZipForGrading(input: { zipB64: string }): Promise<{
  files?: GradeInputFile[];
  skipped?: SkipTally;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const res = unzipSubmission(
    input.zipB64,
    { keepImages: true, keepDocuments: true },
    GRADING_BUDGET
  );
  if (res.error) return { error: res.error };

  const files: GradeInputFile[] = (res.entries ?? []).map((entry) => ({
    name: entry.name,
    // Đuôi file là đủ để ai-service phân loại (`bytes_to_part`); trong .zip
    // không có thông tin mime nào để lấy.
    mimeType: "",
    contentB64: Buffer.from(entry.data).toString("base64"),
    size: entry.data.length,
  }));

  return { files, skipped: res.skipped ?? emptyTally() };
}

/**
 * Chấm bài làm của 1 học sinh. File gửi thẳng nội dung sang ai-service,
 * không upload Storage, không ghi DB — tải lại trang là mất kết quả.
 */
export async function gradeFiles(input: {
  assignmentId: string;
  files: GradeInputFile[];
  /** Mặc định "practice" — giữ nguyên hành vi cho mọi lời gọi cũ. */
  mode?: GradingMode;
  /** Khi đề có nhiều câu nhưng LMS tách ô nộp riêng (VD "1", "2"), chỉ chấm riêng câu đó. */
  targetTask?: string;
}): Promise<{ grade?: GradeResult; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }
  if (input.files.length === 0) {
    return { error: "Chưa chọn file bài làm." };
  }
  if (input.files.length > GRADING_BUDGET.maxFiles) {
    return {
      error: `Tối đa ${GRADING_BUDGET.maxFiles} file mỗi lượt — hãy bỏ bớt file không cần chấm.`,
    };
  }
  // Guard THẬT ở server: vượt `bodySizeLimit` thì Next.js báo lỗi rất mờ mịt.
  const total = input.files.reduce((sum, f) => sum + f.size, 0);
  if (total > GRADING_BUDGET.maxTotalBytes) {
    return {
      error: "Tổng dung lượng file quá lớn — hãy bỏ bớt file lớn rồi thử lại.",
    };
  }

  // RLS chỉ cho giáo viên của khóa đọc được đề này.
  interface AssignmentForGrading {
    title: string;
    instructions: string | null;
    spec_file_path: string | null;
    attachment_file_paths?: string[] | null;
    courses: unknown;
  }

  let assignment: AssignmentForGrading | null = null;

  const resWithAtt = await supabase
    .from("assignments")
    .select(
      "title, instructions, spec_file_path, attachment_file_paths, courses(name)"
    )
    .eq("id", input.assignmentId)
    .single();

  if (resWithAtt.error || !resWithAtt.data) {
    const fallbackRes = await supabase
      .from("assignments")
      .select("title, instructions, spec_file_path, courses(name)")
      .eq("id", input.assignmentId)
      .single();
    if (!fallbackRes.data) {
      return { error: "Không tìm thấy đề bài." };
    }
    assignment = fallbackRes.data;
  } else {
    assignment = resWithAtt.data;
  }

  if (!assignment) {
    return { error: "Không tìm thấy đề bài." };
  }

  if (!assignment.spec_file_path) {
    return { error: "Đề bài chưa có file — tạo lại đề với file đính kèm." };
  }

  const attachmentPaths = extractAttachmentPaths(
    assignment.instructions,
    assignment.attachment_file_paths
  );

  const aiConfig = await getAiConfig();
  if (!aiConfig.ok) {
    return { error: aiConfig.error };
  }

  const mode: GradingMode = input.mode ?? "practice";
  // Đáp án trắc nghiệm đọc RIÊNG: DB chưa áp migration thì lỗi cột → bỏ qua,
  // AI tự giải từ đề như trước (không chặn việc chấm).
  let quizAnswerKey: string | null = null;
  if (mode !== "practice") {
    const { data: keyRow } = await supabase
      .from("assignments")
      .select("quiz_answer_key")
      .eq("id", input.assignmentId)
      .maybeSingle();
    const parsedKey = parseQuizAnswerKey(keyRow?.quiz_answer_key ?? "");
    quizAnswerKey = parsedKey.ok ? parsedKey.key : null;
  }

  try {
    const grade = await callAiService<GradeResult>("/grade-submission", {
      api_key: aiConfig.api_key,
      provider: aiConfig.provider,
      spec_file_path: assignment.spec_file_path,
      attachment_file_paths: attachmentPaths,
      files: input.files.map((f) => ({
        name: f.name,
        mime_type: f.mimeType || null,
        content_b64: f.contentB64,
      })),
      course_name:
        (assignment.courses as unknown as { name: string } | null)?.name ?? "",
      assignment_title: assignment.title,
      instructions: cleanInstructionsForDisplay(assignment.instructions),
      mode,
      target_task: input.targetTask?.trim() || null,
      quiz_answer_key: quizAnswerKey,
    });
    return { grade };
  } catch (err) {
    if (err instanceof AiServiceError) {
      return { error: err.message };
    }
    return {
      error: "Không kết nối được AI service (thử lại sau 30 giây nếu server vừa thức dậy).",
    };
  }
}

