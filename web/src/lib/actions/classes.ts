"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isAcademicLevel } from "@/lib/academic-levels";
import type { LmsImportedSession } from "@/lib/lms-bridge";
import {
  buildSessionsForNewClassFromLms,
  type CurriculumSessionTemplate,
  generateStudentUsername,
} from "@/lib/lms-class-import";
import {
  normalizeStudentNameKey,
  parseBulkStudentNames,
} from "@/lib/substitute-classes";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const CLASS_CODE_PATTERN = /^([A-Z]{2,6}\d{1,3}|DEMO)$/;

export async function createClass(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const courseId = String(formData.get("course_id") ?? "");
  const classCode = String(formData.get("class_code") ?? "")
    .trim()
    .toUpperCase();
  const totalSessions = Number(formData.get("total_sessions") ?? 0);
  const description = String(formData.get("description") ?? "").trim();

  if (!courseId || !classCode || !totalSessions) {
    return { error: "Vui lòng chọn khóa học, nhập mã lớp và số buổi." };
  }
  if (!CLASS_CODE_PATTERN.test(classCode)) {
    return { error: "Mã lớp gồm mã khóa + số thứ tự, VD: JSB01, CSI03." };
  }
  if (totalSessions < 1 || totalSessions > 100) {
    return { error: "Số buổi từ 1 đến 100." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const { error } = await supabase.from("classes").insert({
    course_id: courseId,
    class_code: classCode,
    teacher_id: user.id,
    total_sessions: totalSessions,
    description: description || null,
  });
  if (error) {
    if (error.code === "23505") {
      return { error: `Mã lớp ${classCode} đã tồn tại.` };
    }
    return { error: `Không tạo được lớp: ${error.message}` };
  }

  revalidatePath("/teacher");
  return { success: `Đã tạo lớp ${classCode} (${totalSessions} buổi).` };
}

/**
 * Tạo lớp MỚI: giữ số buổi + chép nguyên giáo án từng buổi (tiêu đề + nội dung)
 * từ MỘT LỚP NGUỒN GIÁO ÁN do GV chọn (thường là lớp KHÁC lớp đang mở — user
 * chốt 2026-07-27), rồi chép ghi danh các thành viên được chọn (lấy từ lớp đang
 * mở). TUYỆT ĐỐI KHÔNG chép nhận xét học viên — lớp mới bắt đầu trống. Sản phẩm
 * cuối khóa cũng không chép (gắn với từng lớp cụ thể).
 */
export async function duplicateClass(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const curriculumClassId = String(formData.get("curriculum_class_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const classCode = String(formData.get("class_code") ?? "")
    .trim()
    .toUpperCase();
  const description = String(formData.get("description") ?? "").trim();
  const studentIds = formData.getAll("student_ids").map(String).filter(Boolean);

  if (!curriculumClassId || !courseId || !classCode) {
    return { error: "Vui lòng chọn lớp lấy giáo án, khóa học và nhập mã lớp mới." };
  }
  if (!CLASS_CODE_PATTERN.test(classCode)) {
    return { error: "Mã lớp gồm mã khóa + số thứ tự, VD: JSB01, CSI03." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  // Đọc lớp nguồn giáo án + giáo án từng buổi (RLS chỉ trả lớp của GV — chọn
  // lớp không phải của mình sẽ ra null và bị chặn ngay dưới).
  const [{ data: source }, { data: sourceSessions }] = await Promise.all([
    supabase
      .from("classes")
      .select("total_sessions")
      .eq("id", curriculumClassId)
      .single(),
    supabase
      .from("sessions")
      .select(
        "session_number, title, content, is_periodic_test, is_project_period, is_final_presentation"
      )
      .eq("class_id", curriculumClassId)
      .order("session_number"),
  ]);
  if (!source) {
    return { error: "Không tìm thấy lớp nguồn giáo án." };
  }

  // Tạo lớp mới — trigger on_class_created tự sinh N buổi trống.
  const { data: created, error: createError } = await supabase
    .from("classes")
    .insert({
      course_id: courseId,
      class_code: classCode,
      teacher_id: user.id,
      total_sessions: source.total_sessions,
      description: description || null,
    })
    .select("id")
    .single();
  if (createError || !created) {
    if (createError?.code === "23505") {
      return { error: `Mã lớp ${classCode} đã tồn tại.` };
    }
    return { error: `Không tạo được lớp: ${createError?.message ?? "lỗi không rõ"}` };
  }
  const newClassId = created.id;

  // Chép giáo án: upsert đè lên các buổi trống trigger vừa tạo (khớp
  // unique(class_id, session_number)). KHÔNG chép session_date — lớp mới có lịch
  // riêng. KHÔNG chép nhận xét (chúng gắn với buổi CŨ, buổi mới là dòng khác).
  if (sourceSessions && sourceSessions.length > 0) {
    const { error: sessionError } = await supabase.from("sessions").upsert(
      sourceSessions.map((s) => ({
        class_id: newClassId,
        session_number: s.session_number,
        title: s.title,
        content: s.content,
        is_periodic_test: s.is_periodic_test ?? false,
        is_project_period: s.is_project_period ?? false,
        is_final_presentation: s.is_final_presentation ?? false,
      })),
      { onConflict: "class_id,session_number" }
    );
    if (sessionError) {
      return {
        error: `Đã tạo lớp ${classCode} nhưng chưa chép được nội dung buổi: ${sessionError.message}. Vào lớp mới soạn tay hoặc xóa rồi thử lại.`,
      };
    }
  }

  // Chép ghi danh các thành viên được chọn.
  if (studentIds.length > 0) {
    const { error: enrollError } = await supabase
      .from("enrollments")
      .insert(studentIds.map((sid) => ({ class_id: newClassId, student_id: sid })));
    if (enrollError) {
      return {
        error: `Đã tạo lớp ${classCode} và chép giáo án, nhưng thêm học viên lỗi: ${enrollError.message}. Vào lớp mới thêm tay.`,
      };
    }
  }

  revalidatePath("/teacher");
  redirect(`/teacher/classes/${newClassId}`);
}

export async function updateClass(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const classCode = String(formData.get("class_code") ?? "")
    .trim()
    .toUpperCase();
  const description = String(formData.get("description") ?? "").trim();

  if (!id || !classCode || !courseId) {
    return { error: "Vui lòng chọn khóa học và nhập mã lớp." };
  }
  if (!CLASS_CODE_PATTERN.test(classCode)) {
    return { error: "Mã lớp gồm mã khóa + số thứ tự, VD: JSB01, CSI03." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("classes")
    .update({
      course_id: courseId,
      class_code: classCode,
      description: description || null,
    })
    .eq("id", id);
  if (error) {
    if (error.code === "23505") {
      return { error: `Mã lớp ${classCode} đã được dùng cho lớp khác.` };
    }
    return { error: `Không cập nhật được: ${error.message}` };
  }

  revalidatePath(`/teacher/classes/${id}`);
  revalidatePath("/teacher");
  return { success: "Đã cập nhật lớp." };
}

export async function deleteClass(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("classes").delete().eq("id", id);
  revalidatePath("/teacher");
  redirect("/teacher");
}

export async function transferStudent(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const enrollmentId = String(formData.get("enrollment_id") ?? "");
  const targetClassId = String(formData.get("target_class_id") ?? "");
  const currentClassId = String(formData.get("current_class_id") ?? "");

  if (!enrollmentId || !targetClassId) {
    return { error: "Vui lòng chọn lớp muốn chuyển đến." };
  }
  if (targetClassId === currentClassId) {
    return { error: "Học viên đang ở lớp này rồi." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("enrollments")
    .update({ class_id: targetClassId })
    .eq("id", enrollmentId);
  if (error) {
    if (error.code === "23505") {
      return { error: "Học viên đã có trong lớp đích." };
    }
    return { error: `Không chuyển được: ${error.message}` };
  }

  revalidatePath(`/teacher/classes/${currentClassId}`);
  return { success: "Đã chuyển lớp cho học viên." };
}

/** Xếp loại học lực giờ tích 1 LẦN cho cả lớp (yêu cầu user 2026-08-28, thay
 *  vì chọn lại mỗi buổi nhận xét) — lưu ở `enrollments.academic_level`, auto
 *  save ngay khi đổi Select trong bảng "Danh sách học viên" (cùng tinh thần
 *  "tick Vắng lưu luôn" đã áp dụng ở review-editor). */
export async function setEnrollmentAcademicLevel(input: {
  enrollmentId: string;
  classId: string;
  level: string;
}): Promise<ActionResult> {
  const level = isAcademicLevel(input.level) ? input.level : null;

  const supabase = await createClient();
  const { error } = await supabase
    .from("enrollments")
    .update({ academic_level: level })
    .eq("id", input.enrollmentId);
  if (error) {
    return { error: `Không lưu được xếp loại: ${error.message}` };
  }

  revalidatePath(`/teacher/classes/${input.classId}`);
  return { success: "Đã lưu xếp loại học lực." };
}

export interface StudentSearchResult {
  id: string;
  full_name: string;
  username: string | null;
}

/** Tìm học viên theo tên hoặc tên tài khoản (RPC vì RLS chặn GV thấy HV lạ). */
export async function searchStudents(
  query: string
): Promise<{ students?: StudentSearchResult[]; error?: string }> {
  if (!query.trim()) {
    return { students: [] };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_students", {
    p_query: query,
  });
  if (error) {
    return { error: `Không tìm được: ${error.message}` };
  }
  return { students: (data ?? []) as StudentSearchResult[] };
}

/** GV thêm thẳng học viên vào lớp (không cần em tự nhập mã lớp). */
export async function addStudentToClass(input: {
  classId: string;
  studentId: string;
}): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("enrollments").insert({
    class_id: input.classId,
    student_id: input.studentId,
  });
  if (error) {
    if (error.code === "23505") {
      return { error: "Học viên đã có trong lớp này rồi." };
    }
    return { error: `Không thêm được: ${error.message}` };
  }

  revalidatePath(`/teacher/classes/${input.classId}`);
  return { success: "Đã thêm học viên vào lớp." };
}

export async function removeStudent(formData: FormData): Promise<void> {
  const enrollmentId = String(formData.get("enrollment_id") ?? "");
  const classId = String(formData.get("class_id") ?? "");
  if (!enrollmentId) return;

  const supabase = await createClient();
  await supabase.from("enrollments").delete().eq("id", enrollmentId);
  revalidatePath(`/teacher/classes/${classId}`);
}

/** Cập nhật thứ tự sắp xếp học viên trong lớp (sort_order). */
export async function updateStudentsOrder(input: {
  classId: string;
  orderedEnrollmentIds: string[];
}): Promise<ActionResult> {
  if (
    !input.classId ||
    !input.orderedEnrollmentIds ||
    input.orderedEnrollmentIds.length === 0
  ) {
    return { error: "Dữ liệu không hợp lệ." };
  }

  const supabase = await createClient();

  const updates = input.orderedEnrollmentIds.map((enrollmentId, index) =>
    supabase
      .from("enrollments")
      .update({ sort_order: index })
      .eq("id", enrollmentId)
      .eq("class_id", input.classId)
  );

  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);
  if (failed && failed.error) {
    return { error: `Không lưu được thứ tự: ${failed.error.message}` };
  }

  revalidatePath(`/teacher/classes/${input.classId}`);
  return { success: "Đã cập nhật thứ tự học viên." };
}

/**
 * Giáo viên sửa họ tên học viên trong lớp (khi học viên đăng ký sai tên).
 * Kiểm tra quyền giáo viên đối với lớp chứa học viên trước khi cập nhật.
 */
export async function updateStudentName(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const studentId = String(formData.get("student_id") ?? "");
  const classId = String(formData.get("class_id") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();

  if (!studentId || !classId) {
    return { error: "Thiếu thông tin học viên hoặc lớp." };
  }
  if (!fullName) {
    return { error: "Họ tên không được để trống." };
  }
  if (fullName.length > 100) {
    return { error: "Họ tên tối đa 100 ký tự." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  // Kiểm tra quyền: caller là teacher của class này và studentId thực sự thuộc classId
  const [{ data: me }, { data: enrollment }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    supabase
      .from("enrollments")
      .select("id")
      .eq("class_id", classId)
      .eq("student_id", studentId)
      .maybeSingle(),
  ]);

  if (me?.role !== "teacher" || !enrollment) {
    return { error: "Bạn không có quyền sửa tên học viên này." };
  }

  // Cập nhật profiles bằng admin client (để bypass RLS profiles_update_own)
  const admin = createAdminClient();
  const { error: profileError } = await admin
    .from("profiles")
    .update({ full_name: fullName })
    .eq("id", studentId);

  if (profileError) {
    return { error: `Không cập nhật được họ tên: ${profileError.message}` };
  }

  // Đồng bộ user_metadata trong auth để nhất quán
  await admin.auth.admin.updateUserById(studentId, {
    user_metadata: { full_name: fullName },
  });

  revalidatePath(`/teacher/classes/${classId}`);
  revalidatePath(`/teacher/classes/${classId}/students/${studentId}`);
  return { success: `Đã đổi tên học viên thành: ${fullName}` };
}

export interface CreatedStudentAccount {
  fullName: string;
  username: string;
  password: string;
}

export interface MatchedStudentAccount {
  fullName: string;
  username: string | null;
}

export interface FailedStudentImport {
  fullName: string;
  reason: string;
}

export interface CreateClassFromLmsInput {
  courseId: string;
  classCode: string;
  totalSessions: number;
  description?: string;
  curriculumClassId?: string | null;
  lmsSessions?: LmsImportedSession[];
  studentNames?: string[];
  defaultPassword?: string;
}

export interface CreateClassFromLmsResult {
  classId?: string;
  classCode?: string;
  sessionsUpdated?: number;
  createdAccounts?: CreatedStudentAccount[];
  matchedStudents?: MatchedStudentAccount[];
  failedStudents?: FailedStudentImport[];
  error?: string;
}

/**
 * Tạo lớp cố định mới từ MindX LMS (nút "➕ Tạo lớp" ở Buổi 1):
 * 1. Tạo lớp mới trong `classes` (trigger tự sinh N buổi).
 * 2. Gộp & lưu đầy đủ nội dung/hình thức buổi từ lớp nguồn giáo án cùng khóa
 *    (bổ sung tiêu đề/nội dung còn thiếu và ngày học thật của cả N buổi từ LMS).
 * 3. Với danh sách học viên từ LMS: tự khớp học viên đã có tài khoản theo họ tên
 *    để ghi danh; em nào chưa có tài khoản thì tự tạo tài khoản mới qua admin API
 *    (trigger `handle_new_user` tự tạo profile + enrollment) và trả bảng tài khoản.
 */
export async function createClassFromLms(
  input: CreateClassFromLmsInput
): Promise<CreateClassFromLmsResult> {
  const courseId = String(input.courseId ?? "").trim();
  const classCode = String(input.classCode ?? "")
    .trim()
    .toUpperCase();
  const totalSessions = Number(input.totalSessions ?? 0);
  const description = String(input.description ?? "").trim();
  const curriculumClassId = (input.curriculumClassId ?? "").trim() || null;
  const defaultPassword = String(input.defaultPassword ?? "123456").trim();

  if (!courseId || !classCode || !totalSessions) {
    return { error: "Vui lòng chọn khóa học, nhập mã lớp và số buổi." };
  }
  if (!CLASS_CODE_PATTERN.test(classCode)) {
    return { error: "Mã lớp gồm mã khóa + số thứ tự, VD: JSB01, PTB36, CSA29." };
  }
  if (totalSessions < 1 || totalSessions > 100) {
    return { error: "Số buổi từ 1 đến 100." };
  }
  if (defaultPassword.length < 6 || defaultPassword.length > 72) {
    return { error: "Mật khẩu mặc định cho tài khoản mới phải từ 6 đến 72 ký tự." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Phiên đăng nhập hết hạn." };
  }

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (me?.role !== "teacher") {
    return { error: "Chỉ giáo viên mới được tạo lớp." };
  }

  // 1. Đọc giáo án lớp nguồn nếu GV chọn (RLS bảo đảm lớp nguồn thuộc chính GV)
  let curriculumSessions: CurriculumSessionTemplate[] = [];
  if (curriculumClassId) {
    const sessRes = await supabase
      .from("sessions")
      .select(
        "session_number, title, content, is_periodic_test, is_project_period, is_final_presentation"
      )
      .eq("class_id", curriculumClassId)
      .order("session_number");

    if (sessRes.error?.message?.includes("is_final_presentation")) {
      const fallback = await supabase
        .from("sessions")
        .select(
          "session_number, title, content, is_periodic_test, is_project_period"
        )
        .eq("class_id", curriculumClassId)
        .order("session_number");
      curriculumSessions = (fallback.data ?? []) as CurriculumSessionTemplate[];
    } else {
      curriculumSessions = (sessRes.data ?? []) as CurriculumSessionTemplate[];
    }
  }

  // 2. Tạo lớp mới (trigger on_class_created tự sinh N buổi trống)
  const { data: createdClass, error: createError } = await supabase
    .from("classes")
    .insert({
      course_id: courseId,
      class_code: classCode,
      teacher_id: user.id,
      total_sessions: totalSessions,
      description: description || null,
    })
    .select("id")
    .single();

  if (createError || !createdClass) {
    if (createError?.code === "23505") {
      return { error: `Mã lớp ${classCode} đã tồn tại.` };
    }
    return {
      error: `Không tạo được lớp: ${createError?.message ?? "lỗi không rõ"}`,
    };
  }
  const newClassId = createdClass.id;

  // 3. Gộp giáo án lớp nguồn + nội dung/ngày học từ LMS cho cả N buổi
  const mergedSessions = buildSessionsForNewClassFromLms({
    totalSessions,
    curriculumSessions,
    lmsSessions: Array.isArray(input.lmsSessions) ? input.lmsSessions : [],
  });

  if (mergedSessions.length > 0) {
    let { error: sessErr } = await supabase.from("sessions").upsert(
      mergedSessions.map((s) => ({
        class_id: newClassId,
        session_number: s.session_number,
        title: s.title,
        content: s.content,
        session_date: s.session_date,
        is_periodic_test: s.is_periodic_test,
        is_project_period: s.is_project_period,
        is_final_presentation: s.is_final_presentation,
      })),
      { onConflict: "class_id,session_number" }
    );
    if (sessErr?.message?.includes("is_final_presentation")) {
      const retry = await supabase.from("sessions").upsert(
        mergedSessions.map((s) => ({
          class_id: newClassId,
          session_number: s.session_number,
          title: s.title,
          content: s.content,
          session_date: s.session_date,
          is_periodic_test: s.is_periodic_test,
          is_project_period: s.is_project_period,
        })),
        { onConflict: "class_id,session_number" }
      );
      sessErr = retry.error;
    }
    if (sessErr) {
      return {
        classId: newClassId,
        classCode,
        error: `Đã tạo lớp ${classCode} nhưng chưa chép được nội dung buổi: ${sessErr.message}`,
      };
    }
  }

  // 4. Tự khớp học viên đã có tài khoản & tạo tài khoản mới cho em chưa có
  const cleanedNames = parseBulkStudentNames(
    (input.studentNames ?? []).join("\n")
  );
  const createdAccounts: CreatedStudentAccount[] = [];
  const matchedStudents: MatchedStudentAccount[] = [];
  const failedStudents: FailedStudentImport[] = [];

  if (cleanedNames.length > 0) {
    const admin = createAdminClient();
    const [{ data: allProfilesData }, { data: myEnrollmentsData }] =
      await Promise.all([
        admin.from("profiles").select("id, full_name, username, role"),
        // RLS enrollments_teacher_all chỉ trả học viên trong các lớp của chính GV này
        supabase.from("enrollments").select("student_id"),
      ]);

    const allProfiles = (allProfilesData ?? []) as {
      id: string;
      full_name: string;
      username: string | null;
      role: string;
    }[];
    const myStudentIds = new Set(
      (myEnrollmentsData ?? []).map((e) => e.student_id)
    );
    const takenUsernames = new Set(
      allProfiles
        .map((p) => p.username?.trim().toLowerCase())
        .filter((u): u is string => Boolean(u))
    );

    const myStudentsByName = new Map<string, typeof allProfiles>();
    const allStudentsByName = new Map<string, typeof allProfiles>();
    for (const p of allProfiles) {
      if (p.role !== "student") continue;
      const key = normalizeStudentNameKey(p.full_name);
      if (!key) continue;
      const allList = allStudentsByName.get(key) ?? [];
      allList.push(p);
      allStudentsByName.set(key, allList);
      if (myStudentIds.has(p.id)) {
        const myList = myStudentsByName.get(key) ?? [];
        myList.push(p);
        myStudentsByName.set(key, myList);
      }
    }

    const enrolledIds = new Set<string>();

    for (let idx = 0; idx < cleanedNames.length; idx++) {
      const fullName = cleanedNames[idx];
      const key = normalizeStudentNameKey(fullName);

      // Ưu tiên khớp 1-1 học viên từng học lớp của chính GV, rồi mới đến toàn hệ thống
      const myHits = (myStudentsByName.get(key) ?? []).filter(
        (p) => !enrolledIds.has(p.id)
      );
      const allHits = (allStudentsByName.get(key) ?? []).filter(
        (p) => !enrolledIds.has(p.id)
      );
      const matched =
        myHits.length === 1
          ? myHits[0]
          : allHits.length === 1
            ? allHits[0]
            : null;

      if (matched) {
        let { error: enrollErr } = await supabase.from("enrollments").insert({
          class_id: newClassId,
          student_id: matched.id,
          sort_order: idx,
        });
        if (enrollErr?.message?.includes("sort_order")) {
          const retry = await supabase.from("enrollments").insert({
            class_id: newClassId,
            student_id: matched.id,
          });
          enrollErr = retry.error;
        }
        if (enrollErr && enrollErr.code !== "23505") {
          failedStudents.push({ fullName, reason: enrollErr.message });
        } else {
          enrolledIds.add(matched.id);
          matchedStudents.push({
            fullName: matched.full_name,
            username: matched.username,
          });
        }
        continue;
      }

      // Chưa có tài khoản -> tạo tài khoản mới qua admin API (trigger tự tạo profile + enrollment)
      const username = generateStudentUsername(fullName, takenUsernames);
      const { data: authCreated, error: userErr } =
        await admin.auth.admin.createUser({
          email: `${username}@eduverse.local`,
          password: defaultPassword,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
            role: "student",
            username,
            class_code: classCode,
          },
        });

      if (userErr || !authCreated?.user) {
        failedStudents.push({
          fullName,
          reason: userErr?.message ?? "Không tạo được tài khoản.",
        });
        continue;
      }

      enrolledIds.add(authCreated.user.id);
      // Giữ đúng thứ tự danh sách học viên từ LMS (bỏ qua nếu DB chưa có cột sort_order)
      await supabase
        .from("enrollments")
        .update({ sort_order: idx })
        .eq("class_id", newClassId)
        .eq("student_id", authCreated.user.id);

      createdAccounts.push({
        fullName,
        username,
        password: defaultPassword,
      });
    }
  }

  revalidatePath("/teacher");
  return {
    classId: newClassId,
    classCode,
    sessionsUpdated: mergedSessions.length,
    createdAccounts,
    matchedStudents,
    failedStudents,
  };
}

