// E2E đáp án trắc nghiệm của đề Checkpoint (`assignments.quiz_answer_key`).
//
// Rủi ro số 1 của cột này là LỘ ĐÁP ÁN cho học viên trước giờ kiểm tra: đề
// Checkpoint có link công khai `/d/<slug>` và trang đó hiển thị `instructions`
// — vì vậy đáp án nằm ở cột riêng. Các ca dưới đây kiểm hàng rào ở CẢ hai tầng:
// RLS (gọi REST trần bằng phiên học viên / GV khóa khác) và trang công khai
// (`loadPublicCheckpoint`, chạy bằng admin client).
//
// Chạy: pnpm test:e2e (cần .env.local + mạng + migration 20261228010000).
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createAssignment, updateAssignment } from "@/lib/actions/grading";
import { loadPublicCheckpoint } from "@/lib/checkpoint-data";

import {
  admin,
  cleanupAll,
  clientFor,
  createUser,
  runAs,
  trackCourseCode,
  trackFile,
  uniqueSuffix,
  type TestUser,
} from "./_harness";

const ts = uniqueSuffix();
const CODE = `QK${String(ts).slice(-4)}`;
const SESSION = 5;
const KEY = "1B 2A 3C 4D";

let gv: TestUser;
let otherGv: TestUser;
let student: TestUser;
let courseId: string;
let assignmentId: string;

async function storedKey(): Promise<string | null> {
  const { data, error } = await admin()
    .from("assignments")
    .select("quiz_answer_key")
    .eq("id", assignmentId)
    .single();
  if (error) throw new Error(`Đọc quiz_answer_key: ${error.message}`);
  return data.quiz_answer_key;
}

beforeAll(async () => {
  gv = await createUser(`qk.gv.${ts}`, { full_name: "GV Dap An", role: "teacher" });
  otherGv = await createUser(`qk.gv2.${ts}`, { full_name: "GV Khac", role: "teacher" });

  const teacher = await clientFor(gv);
  const { data: course, error: courseErr } = await teacher
    .from("courses")
    .insert({ code: CODE, name: "Khoa Dap An", teacher_id: gv.id })
    .select("id")
    .single();
  if (courseErr) throw new Error(`Tạo khóa: ${courseErr.message}`);
  courseId = course.id;
  trackCourseCode(CODE);

  const { error: classErr } = await teacher.from("classes").insert({
    course_id: courseId,
    class_code: `${CODE}01`,
    teacher_id: gv.id,
    total_sessions: 9,
  });
  if (classErr) throw new Error(`Mở lớp: ${classErr.message}`);

  // Học viên THẬT của lớp — có quyền đọc dữ liệu lớp mình, nên ca RLS bên dưới
  // không pass suông vì "không liên quan".
  student = await createUser(`qk.hv.${ts}`, {
    full_name: "Hoc Vien",
    role: "student",
    class_code: `${CODE}01`,
  });

  const form = new FormData();
  form.set("course_id", courseId);
  form.set("session_number", String(SESSION));
  form.set("title", `[${CODE} - Checkpoints] Buổi ${SESSION}`);
  form.set(
    "spec_file",
    new File(["TRẮC NGHIỆM\nCÂU HỎI 1: ...\nTHỰC HÀNH\nĐề bài ..."], "checkpoint.txt", {
      type: "text/plain",
    })
  );
  form.set("quiz_answer_key", "1-b, 2-a, 3-c, 4-d");
  const res = await runAs(gv, () => createAssignment({}, form));
  if (res.error) throw new Error(`Tạo đề: ${res.error}`);

  const { data: row } = await admin()
    .from("assignments")
    .select("id, spec_file_path")
    .eq("course_id", courseId)
    .eq("session_number", SESSION)
    .single();
  assignmentId = row!.id;
  if (row!.spec_file_path) trackFile(row!.spec_file_path);
});

afterAll(cleanupAll);

describe("quiz_answer_key — giáo viên lưu đáp án", () => {
  it("should store the key in the normalized form when creating a checkpoint", async () => {
    expect(await storedKey()).toBe(KEY);
  });

  it("should reject an unreadable key and keep the saved one", async () => {
    const form = new FormData();
    form.set("id", assignmentId);
    form.set("title", `[${CODE} - Checkpoints] Buổi ${SESSION}`);
    form.set("quiz_answer_key", "đáp án là 1Z");
    const res = await runAs(gv, () => updateAssignment({}, form));

    expect(res.error).toBeTruthy();
    expect(await storedKey()).toBe(KEY);
  });

  it("should leave the key alone when the edit form does not send it", async () => {
    const form = new FormData();
    form.set("id", assignmentId);
    form.set("title", `[${CODE} - Checkpoints] Buổi ${SESSION} (sửa tên)`);
    const res = await runAs(gv, () => updateAssignment({}, form));

    expect(res.success, res.error).toBeTruthy();
    expect(await storedKey()).toBe(KEY);
  });
});

describe("quiz_answer_key — không lộ cho người khác", () => {
  it("should hide the key from a student of the class (RLS)", async () => {
    const asStudent = await clientFor(student);
    const { data } = await asStudent
      .from("assignments")
      .select("id, quiz_answer_key")
      .eq("id", assignmentId);

    expect(data ?? []).toEqual([]);
  });

  it("should hide the key from a teacher of another course (RLS)", async () => {
    const asOther = await clientFor(otherGv);
    const { data } = await asOther
      .from("assignments")
      .select("id, quiz_answer_key")
      .eq("id", assignmentId);

    expect(data ?? []).toEqual([]);
  });

  it("should not include the key on the public checkpoint page", async () => {
    // Ca có dữ liệu thật để lộ: dòng đề CÓ đáp án, trang công khai đọc bằng admin.
    const page = await loadPublicCheckpoint(assignmentId);

    expect(page, "đề Checkpoint phải mở được công khai").not.toBeNull();
    expect(JSON.stringify(page)).not.toContain(KEY);
    expect(JSON.stringify(page)).not.toContain("quiz_answer_key");
  });
});
