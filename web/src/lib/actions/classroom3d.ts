"use server";

import { revalidatePath } from "next/cache";

import { getAiConfig } from "@/lib/actions/api-key";
import { driveLinksOfStudents } from "@/lib/actions/drive-link";
import { AiServiceError, callAiService } from "@/lib/ai-client";
import {
  computeClassroomUnlocks,
  defaultAvatarForUser,
  sanitizeAvatarConfig,
} from "@/lib/classroom3d/avatar";
import { getFallbackQuizQuestions } from "@/lib/classroom3d/minigames";
import {
  type CityBugHuntState,
  buildLessonBugHuntFromQuestions,
  resolveLatestSessionTopicLabel,
} from "@/lib/classroom3d/pedagogy-upgrades";
import {
  computeNextClassRoom3DAccess,
  mergeAvatarAndRoom3DAccess,
  parseTeacherRoom3DAccess,
} from "@/lib/classroom3d/room-access";
import type { AvatarConfig, QuizQuestion } from "@/lib/classroom3d/types";
import {
  computeProjectReadiness,
  getCourseTrackTheme,
} from "@/lib/course-theme";
import type { Json } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

export interface SaveAvatarResult {
  error?: string;
  savedToDb?: boolean;
  config?: AvatarConfig;
}

/**
 * Lưu cấu hình Avatar 3D cá nhân của người dùng hiện tại vào bảng `user_avatars`.
 * Đối chiếu thành tích thật từ DB để chống mở khóa vượt quyền, và fallback êm nếu DB chưa áp migration.
 */
export async function saveUserAvatarConfig(
  classId: string,
  rawConfig: AvatarConfig
): Promise<SaveAvatarResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Vui lòng đăng nhập lại." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role: "teacher" | "student" =
    profile?.role === "teacher" ? "teacher" : "student";

  let unlocks = computeClassroomUnlocks({
    hasDriveLink: true,
    projectReadinessPercent: 100,
    commentsGivenCount: 10,
    isTeacher: true,
  });

  if (role === "student") {
    const [driveLinks, { data: myProject }, { count: commentCount }] =
      await Promise.all([
        driveLinksOfStudents([user.id]),
        supabase
          .from("projects")
          .select("name, description, features, image_urls, repo_url, demo_url")
          .eq("class_id", classId)
          .eq("student_id", user.id)
          .maybeSingle(),
        supabase
          .from("project_comments")
          .select("id", { count: "exact", head: true })
          .eq("author_id", user.id),
      ]);

    const readiness = myProject
      ? computeProjectReadiness({
          name: myProject.name,
          description: myProject.description ?? "",
          featuresText: myProject.features.join("\n"),
          imageCount: myProject.image_urls.length,
          repoUrl: myProject.repo_url ?? "",
          demoUrl: myProject.demo_url ?? "",
        }).percent
      : 0;

    unlocks = computeClassroomUnlocks({
      hasDriveLink: Boolean(driveLinks[user.id]),
      projectReadinessPercent: readiness,
      commentsGivenCount: commentCount ?? 0,
      isTeacher: false,
    });
  }

  const fallback = defaultAvatarForUser(user.id, role);
  const cleanConfig = sanitizeAvatarConfig(rawConfig, fallback, unlocks);

  const { data: existingRow } = await supabase
    .from("user_avatars")
    .select("config")
    .eq("user_id", user.id)
    .maybeSingle();

  const mergedConfig = mergeAvatarAndRoom3DAccess(
    existingRow?.config,
    cleanConfig as unknown as Record<string, unknown>
  );

  const { error } = await supabase.from("user_avatars").upsert(
    {
      user_id: user.id,
      config: mergedConfig as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    // Graceful fallback nếu migration `user_avatars` chưa kịp áp lên Supabase
    return {
      savedToDb: false,
      config: cleanConfig,
    };
  }

  return {
    savedToDb: true,
    config: cleanConfig,
  };
}

export interface ToggleRoom3DResult {
  ok: boolean;
  enabled: boolean;
  error?: string;
}

/**
 * Giáo viên Bật / Tắt Phòng 3D cho một lớp cụ thể để tránh học sinh chơi quá nhiều trong giờ học.
 * Khi tắt: ẩn luôn tab "Phòng 3D" bên phía học sinh và chặn truy cập URL trực tiếp ở phía Server.
 */
export async function setClassRoom3DEnabledAction(
  classId: string,
  enabled: boolean
): Promise<ToggleRoom3DResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, enabled: !enabled, error: "Vui lòng đăng nhập lại." };
  }

  const [{ data: cls }, { data: allMyClasses }, { data: avatarRow }] =
    await Promise.all([
      supabase
        .from("classes")
        .select("id, teacher_id")
        .eq("id", classId)
        .maybeSingle(),
      supabase.from("classes").select("id").eq("teacher_id", user.id),
      supabase
        .from("user_avatars")
        .select("config")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

  if (!cls || cls.teacher_id !== user.id) {
    return {
      ok: false,
      enabled: !enabled,
      error: "Chỉ giáo viên phụ trách lớp mới có quyền bật/tắt Phòng 3D.",
    };
  }

  const allTeacherClassIds = (allMyClasses ?? []).map((c) => c.id);
  const currentAccess = parseTeacherRoom3DAccess(avatarRow?.config);
  const nextAccess = computeNextClassRoom3DAccess(
    currentAccess,
    classId,
    enabled,
    allTeacherClassIds
  );
  const merged = mergeAvatarAndRoom3DAccess(
    avatarRow?.config,
    null,
    nextAccess
  );

  const { error } = await supabase.from("user_avatars").upsert(
    {
      user_id: user.id,
      config: merged as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return {
      ok: false,
      enabled: !enabled,
      error: "Không lưu được cài đặt Phòng 3D. Vui lòng thử lại.",
    };
  }

  revalidatePath("/teacher");
  revalidatePath(`/teacher/classes/${classId}`);
  revalidatePath("/student/classes/[classId]", "layout");
  revalidatePath("/student/classes/[classId]/room-3d", "page");
  revalidatePath(`/student/classes/${classId}`, "layout");
  revalidatePath(`/student/classes/${classId}/room-3d`);

  return { ok: true, enabled };
}

/**
 * Giáo viên Bật / Tắt Phòng 3D cho TẤT CẢ các lớp mình phụ trách cùng lúc (1 chạm trên trang danh sách lớp).
 */
export async function setAllClassesRoom3DEnabledAction(
  enabled: boolean
): Promise<ToggleRoom3DResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, enabled: !enabled, error: "Vui lòng đăng nhập lại." };
  }

  const [{ data: profile }, { data: myClasses }, { data: avatarRow }] =
    await Promise.all([
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      supabase.from("classes").select("id").eq("teacher_id", user.id),
      supabase
        .from("user_avatars")
        .select("config")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

  if (profile?.role !== "teacher") {
    return {
      ok: false,
      enabled: !enabled,
      error: "Chỉ giáo viên mới có quyền bật/tắt Phòng 3D.",
    };
  }

  const allIds = (myClasses ?? []).map((c) => c.id);
  const merged = mergeAvatarAndRoom3DAccess(avatarRow?.config, null, {
    disabledClassIds: enabled ? [] : allIds,
    disabledForAllClasses: !enabled,
  });

  const { error } = await supabase.from("user_avatars").upsert(
    {
      user_id: user.id,
      config: merged as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return {
      ok: false,
      enabled: !enabled,
      error: "Không lưu được cài đặt Phòng 3D.",
    };
  }

  revalidatePath("/teacher");
  revalidatePath("/student", "layout");
  revalidatePath("/student/classes/[classId]", "layout");
  revalidatePath("/student/classes/[classId]/room-3d", "page");
  for (const cid of allIds) {
    revalidatePath(`/teacher/classes/${cid}`);
    revalidatePath(`/student/classes/${cid}`, "layout");
    revalidatePath(`/student/classes/${cid}/room-3d`);
  }

  return { ok: true, enabled };
}

export interface GenerateQuizResult {
  questions: QuizQuestion[];
  source: "ai" | "fallback";
  notice?: string;
}

/**
 * Giáo viên bấm 1 chạm sinh 5 câu hỏi trắc nghiệm 3D bám sát các buổi học vừa dạy của lớp.
 * Tự động fallback về ngân hàng câu hỏi theo môn nếu AI Service đang khởi động hoặc lỗi mạng.
 */
export async function generateClassroomQuizAction(
  classId: string,
  topicHint?: string
): Promise<GenerateQuizResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      questions: getFallbackQuizQuestions("other"),
      source: "fallback",
      notice: "Phiên đăng nhập hết hạn — dùng bộ câu hỏi mẫu.",
    };
  }

  const [{ data: cls }, { data: sessions }] = await Promise.all([
    supabase
      .from("classes")
      .select("id, class_code, teacher_id, courses(code, name)")
      .eq("id", classId)
      .single(),
    supabase
      .from("sessions")
      .select("session_number, title, content")
      .eq("class_id", classId)
      .order("session_number", { ascending: false })
      .limit(5),
  ]);

  if (!cls || cls.teacher_id !== user.id) {
    return {
      questions: getFallbackQuizQuestions("other"),
      source: "fallback",
      notice: "Chỉ giáo viên phụ trách lớp mới có thể tạo Quiz AI.",
    };
  }

  const courseObj = cls.courses as unknown as { code: string; name: string } | null;
  const courseCode = courseObj?.code ?? cls.class_code;
  const courseName = courseObj?.name ?? "Lập trình";
  const trackKey = getCourseTrackTheme(courseCode, courseName).key;

  const recentTopics = (sessions ?? [])
    .filter((s) => Boolean(s.content || s.title))
    .map(
      (s) =>
        `Buổi ${s.session_number} (${s.title ?? ""}): ${(s.content ?? "").slice(0, 240)}`
    );

  try {
    const aiConfig = await getAiConfig();
    if (!aiConfig.ok) {
      return {
        questions: getFallbackQuizQuestions(trackKey),
        source: "fallback",
        notice: `${aiConfig.error} Đã chuyển sang bộ 5 câu trắc nghiệm ${courseCode} sẵn có!`,
      };
    }
    const res = await callAiService<{
      questions: {
        question: string;
        options: string[];
        correct_index: number;
        explanation: string;
      }[];
    }>("/generate-classroom-quiz", {
      course_name: courseName,
      course_code: courseCode,
      class_code: cls.class_code,
      recent_topics: recentTopics,
      topic_hint: topicHint?.trim() || null,
      count: 5,
      api_key: aiConfig.api_key ?? undefined,
      provider: aiConfig.provider,
    });

    const mapped: QuizQuestion[] = (res.questions ?? [])
      .filter((q) => q.question && Array.isArray(q.options) && q.options.length >= 4)
      .slice(0, 5)
      .map((q, idx) => ({
        id: `ai-q-${Date.now()}-${idx}`,
        question: q.question,
        options: [q.options[0], q.options[1], q.options[2], q.options[3]],
        correctIndex: (
          q.correct_index >= 0 && q.correct_index <= 3 ? q.correct_index : 0
        ) as 0 | 1 | 2 | 3,
        explanation: q.explanation || "Câu trả lời rất xuất sắc!",
      }));

    if (mapped.length >= 3) {
      return { questions: mapped, source: "ai" };
    }
  } catch (err: unknown) {
    const msg =
      err instanceof AiServiceError
        ? err.message
        : "Không gọi được máy chủ AI lúc này.";
    return {
      questions: getFallbackQuizQuestions(trackKey),
      source: "fallback",
      notice: `${msg} Đã chuyển sang bộ 5 câu trắc nghiệm ${courseCode} sẵn có để lớp chơi ngay!`,
    };
  }

  return {
    questions: getFallbackQuizQuestions(trackKey),
    source: "fallback",
    notice: "Đã nạp bộ 5 câu trắc nghiệm theo lộ trình môn học!",
  };
}

export interface GenerateBugHuntResult {
  hunt: CityBugHuntState;
  source: "ai" | "fallback";
  notice?: string;
}

/**
 * Giáo viên thả 10 Quái Vật Bug 3D rải khắp 12 khu phố dựa trên bài học gần nhất của lớp!
 * Gọi AI sinh bộ câu hỏi gỡ lỗi sát bài học; nếu AI bận/hết quota thì tự lùi về 10 câu chuẩn theo môn.
 */
export async function generateClassroomBugHuntAction(
  classId: string
): Promise<GenerateBugHuntResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      hunt: buildLessonBugHuntFromQuestions("Lập trình cơ bản", "app"),
      source: "fallback",
      notice: "Phiên đăng nhập hết hạn, đã nạp 10 Bug mẫu.",
    };
  }

  const [{ data: cls }, { data: sessions }] = await Promise.all([
    supabase
      .from("classes")
      .select("id, class_code, teacher_id, courses(code, name)")
      .eq("id", classId)
      .single(),
    supabase
      .from("sessions")
      .select("session_number, title, content")
      .eq("class_id", classId)
      .order("session_number", { ascending: false })
      .limit(5),
  ]);

  const courseObj = cls?.courses as unknown as {
    code: string;
    name: string;
  } | null;
  const courseCode = courseObj?.code ?? cls?.class_code ?? "CODE";
  const courseName = courseObj?.name ?? "Lập trình";
  const trackKey = getCourseTrackTheme(courseCode, courseName).key;
  const sessionList = (sessions ?? []).map((s) => ({
    sessionNumber: s.session_number,
    title: s.title ?? "",
    content: s.content ?? null,
  }));
  const sessionTitle = resolveLatestSessionTopicLabel(sessionList, courseName);

  if (!cls || cls.teacher_id !== user.id) {
    return {
      hunt: buildLessonBugHuntFromQuestions(sessionTitle, trackKey),
      source: "fallback",
    };
  }

  try {
    const aiResult = await generateClassroomQuizAction(
      classId,
      `Sửa lỗi Bug thường gặp trong ${sessionTitle}`
    );
    if (aiResult.source === "ai" && aiResult.questions.length >= 3) {
      return {
        hunt: buildLessonBugHuntFromQuestions(
          sessionTitle,
          trackKey,
          aiResult.questions
        ),
        source: "ai",
      };
    }
  } catch {
    // Fallback êm xuống bộ 10 Bug chuyên ngành
  }

  return {
    hunt: buildLessonBugHuntFromQuestions(sessionTitle, trackKey),
    source: "fallback",
    notice: `Đã thả 10 Quái Vật Bug theo chủ đề "${sessionTitle}" ra khắp 12 khu phố!`,
  };
}
