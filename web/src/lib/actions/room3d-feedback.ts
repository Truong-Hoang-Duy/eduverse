"use server";

import { revalidatePath } from "next/cache";

import {
  FALLBACK_FEEDBACK_ADMIN_KEY,
  FALLBACK_FEEDBACK_ITEMS_KEY,
  type FallbackStoredFeedbackEntry,
  MAX_FALLBACK_FEEDBACKS_PER_USER,
  type Room3DFeedbackCategory,
  type Room3DFeedbackItem,
  type Room3DFeedbackStats,
  type Room3DFeedbackStatus,
  computeRoom3DFeedbackStats,
  isValidFeedbackCategory,
  isValidFeedbackStatus,
  parseFallbackFeedbackEntries,
  parseTeacherFeedbackAdminMap,
  validateRoom3DFeedbackInput,
} from "@/lib/classroom3d/game-feedback";
import {
  EDUCATIONAL_MODERATION_WARNING,
  checkEducationalContent,
} from "@/lib/content-moderation";
import type { Json } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

function isMissingFeedbackTableError(err: {
  code?: string;
  message?: string;
} | null): boolean {
  if (!err) return false;
  return (
    err.code === "PGRST205" ||
    err.code === "42P01" ||
    Boolean(err.message?.includes("room3d_feedbacks"))
  );
}

export interface SubmitRoom3DFeedbackResult {
  ok: boolean;
  error?: string;
  item?: Room3DFeedbackItem;
}

/**
 * Học viên hoặc Giáo viên gửi góp ý cải tiến Trò chơi 3D:
 * - Lưu ưu tiên vào bảng `public.room3d_feedbacks` (RLS chặt: chỉ tác giả & GV lớp đọc được).
 * - Tự động fallback êm sang `user_avatars.config` nếu DB chưa kịp dán migration mới!
 */
export async function submitRoom3DFeedbackAction(params: {
  classId: string;
  category: Room3DFeedbackCategory;
  rating: number;
  content: string;
  contextBadge?: string | null;
}): Promise<SubmitRoom3DFeedbackResult> {
  const validated = validateRoom3DFeedbackInput(params);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "Vui lòng đăng nhập lại." };
  }

  const [{ data: profile }, { data: cls }, { data: enrollment }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", user.id)
        .single(),
      supabase
        .from("classes")
        .select("id, class_code, teacher_id")
        .eq("id", params.classId)
        .maybeSingle(),
      supabase
        .from("enrollments")
        .select("id")
        .eq("class_id", params.classId)
        .eq("student_id", user.id)
        .maybeSingle(),
    ]);

  if (!profile || !cls) {
    return { ok: false, error: "Không tìm thấy thông tin lớp học." };
  }

  const isClassTeacher =
    profile.role === "teacher" && cls.teacher_id === user.id;
  const isClassStudent = Boolean(enrollment);
  if (!isClassTeacher && !isClassStudent) {
    return {
      ok: false,
      error: "Bạn không thuộc lớp học này để gửi góp ý.",
    };
  }

  const authorRole: "teacher" | "student" = isClassTeacher
    ? "teacher"
    : "student";
  const nowIso = new Date().toISOString();

  // 1) Thử ghi vào bảng `room3d_feedbacks`
  const { data: inserted, error: insertError } = await supabase
    .from("room3d_feedbacks")
    .insert({
      class_id: cls.id,
      author_id: user.id,
      author_role: authorRole,
      category: validated.cleanCategory,
      rating: validated.cleanRating,
      context_badge: validated.cleanContextBadge,
      content: validated.cleanContent,
      status: "new",
    })
    .select("*")
    .single();

  if (!insertError && inserted) {
    revalidatePath(`/teacher/classes/${cls.id}`);
    return {
      ok: true,
      item: {
        id: inserted.id,
        classId: cls.id,
        classCode: cls.class_code,
        authorId: user.id,
        authorName: profile.full_name,
        authorRole,
        category: isValidFeedbackCategory(inserted.category)
          ? inserted.category
          : validated.cleanCategory,
        rating: inserted.rating,
        contextBadge: inserted.context_badge,
        content: inserted.content,
        status: isValidFeedbackStatus(inserted.status)
          ? inserted.status
          : "new",
        teacherNote: inserted.teacher_note,
        createdAt: inserted.created_at,
      },
    };
  }

  if (!isMissingFeedbackTableError(insertError)) {
    return {
      ok: false,
      error: "Không gửi được góp ý lúc này. Vui lòng thử lại.",
    };
  }

  // 2) Fallback 0-downtime vào `user_avatars.config` của chính người gửi (giữ nguyên toàn bộ cấu hình Avatar & Phòng 3D)
  const { data: avatarRow } = await supabase
    .from("user_avatars")
    .select("config")
    .eq("user_id", user.id)
    .maybeSingle();

  const baseConfig =
    avatarRow?.config &&
    typeof avatarRow.config === "object" &&
    !Array.isArray(avatarRow.config)
      ? { ...(avatarRow.config as Record<string, unknown>) }
      : {};

  const existingEntries = parseFallbackFeedbackEntries(baseConfig);
  const newEntry: FallbackStoredFeedbackEntry = {
    id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    classId: cls.id,
    authorRole,
    category: validated.cleanCategory,
    rating: validated.cleanRating,
    contextBadge: validated.cleanContextBadge,
    content: validated.cleanContent,
    createdAt: nowIso,
  };

  const nextEntries = [newEntry, ...existingEntries].slice(
    0,
    MAX_FALLBACK_FEEDBACKS_PER_USER
  );
  const nextConfig = {
    ...baseConfig,
    [FALLBACK_FEEDBACK_ITEMS_KEY]: nextEntries,
  };

  const { error: fallbackErr } = await supabase.from("user_avatars").upsert(
    {
      user_id: user.id,
      config: nextConfig as unknown as Json,
      updated_at: nowIso,
    },
    { onConflict: "user_id" }
  );

  if (fallbackErr) {
    return {
      ok: false,
      error: "Không lưu được góp ý. Vui lòng thử lại sau.",
    };
  }

  revalidatePath(`/teacher/classes/${cls.id}`);
  return {
    ok: true,
    item: {
      id: newEntry.id,
      classId: cls.id,
      classCode: cls.class_code,
      authorId: user.id,
      authorName: profile.full_name,
      authorRole,
      category: newEntry.category,
      rating: newEntry.rating,
      contextBadge: newEntry.contextBadge,
      content: newEntry.content,
      status: "new",
      teacherNote: null,
      createdAt: newEntry.createdAt,
    },
  };
}

export interface ListRoom3DFeedbacksResult {
  ok: boolean;
  items: Room3DFeedbackItem[];
  stats: Room3DFeedbackStats;
  error?: string;
}

/**
 * Đọc danh sách góp ý:
 * - Học viên: chỉ nhận các góp ý do chính em gửi ở lớp đó (kèm trạng thái & phản hồi của thầy).
 * - Giáo viên: nhận toàn bộ góp ý của lớp `classId` HOẶC xuyên toàn bộ các lớp mình phụ trách (`includeAllMyClasses = true`)!
 */
export async function listRoom3DFeedbacksAction(
  classId: string,
  includeAllMyClasses: boolean = false
): Promise<ListRoom3DFeedbacksResult> {
  const emptyStats = computeRoom3DFeedbackStats([]);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      items: [],
      stats: emptyStats,
      error: "Phiên đăng nhập đã hết hạn.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();
  if (!profile) {
    return { ok: false, items: [], stats: emptyStats };
  }

  const isTeacher = profile.role === "teacher";
  let targetClasses: { id: string; class_code: string; teacher_id: string }[] =
    [];

  if (isTeacher && includeAllMyClasses) {
    const { data: myClasses } = await supabase
      .from("classes")
      .select("id, class_code, teacher_id")
      .eq("teacher_id", user.id);
    targetClasses = myClasses ?? [];
  } else {
    const { data: oneCls } = await supabase
      .from("classes")
      .select("id, class_code, teacher_id")
      .eq("id", classId)
      .maybeSingle();
    if (oneCls) targetClasses = [oneCls];
  }

  if (targetClasses.length === 0) {
    return { ok: true, items: [], stats: emptyStats };
  }

  const classCodeById = new Map(
    targetClasses.map((c) => [c.id, c.class_code])
  );
  const classIds = targetClasses.map((c) => c.id);

  // 1) Ưu tiên đọc từ bảng `room3d_feedbacks`
  let query = supabase
    .from("room3d_feedbacks")
    .select("*")
    .in("class_id", classIds)
    .order("created_at", { ascending: false })
    .limit(200);

  if (!isTeacher) {
    query = query.eq("author_id", user.id);
  }

  const { data: dbRows, error: dbErr } = await query;

  if (!dbErr && dbRows) {
    const authorIds = Array.from(new Set(dbRows.map((r) => r.author_id)));
    const { data: authors } =
      authorIds.length > 0
        ? await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", authorIds)
        : { data: [] as { id: string; full_name: string }[] };
    const nameById = new Map(
      (authors ?? []).map((a) => [a.id, a.full_name])
    );

    const items: Room3DFeedbackItem[] = dbRows.map((row) => ({
      id: row.id,
      classId: row.class_id,
      classCode: classCodeById.get(row.class_id) ?? "",
      authorId: row.author_id,
      authorName:
        nameById.get(row.author_id) ??
        (row.author_id === user.id ? profile.full_name : "Học viên"),
      authorRole: row.author_role === "teacher" ? "teacher" : "student",
      category: isValidFeedbackCategory(row.category) ? row.category : "idea",
      rating: row.rating,
      contextBadge: row.context_badge,
      content: row.content,
      status: isValidFeedbackStatus(row.status) ? row.status : "new",
      teacherNote: row.teacher_note,
      createdAt: row.created_at,
    }));

    return {
      ok: true,
      items,
      stats: computeRoom3DFeedbackStats(items),
    };
  }

  if (!isMissingFeedbackTableError(dbErr)) {
    return {
      ok: false,
      items: [],
      stats: emptyStats,
      error: "Không tải được danh sách góp ý.",
    };
  }

  // 2) Fallback đọc từ `user_avatars.config` (hoạt động tức thì ngay cả trước khi dán migration SQL!)
  const teacherId = targetClasses[0].teacher_id;
  if (!isTeacher) {
    const [{ data: myAvatar }, { data: teacherAvatar }] = await Promise.all([
      supabase
        .from("user_avatars")
        .select("config")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("user_avatars")
        .select("config")
        .eq("user_id", teacherId)
        .maybeSingle(),
    ]);

    const adminMap = parseTeacherFeedbackAdminMap(teacherAvatar?.config);
    const myEntries = parseFallbackFeedbackEntries(myAvatar?.config).filter(
      (e) => classCodeById.has(e.classId) && !adminMap[e.id]?.deleted
    );

    const items: Room3DFeedbackItem[] = myEntries.map((e) => ({
      id: e.id,
      classId: e.classId,
      classCode: classCodeById.get(e.classId) ?? "",
      authorId: user.id,
      authorName: profile.full_name,
      authorRole: e.authorRole,
      category: e.category,
      rating: e.rating,
      contextBadge: e.contextBadge,
      content: e.content,
      status: adminMap[e.id]?.status ?? "new",
      teacherNote: adminMap[e.id]?.teacherNote ?? null,
      createdAt: e.createdAt,
    }));

    return {
      ok: true,
      items,
      stats: computeRoom3DFeedbackStats(items),
    };
  }

  // Giáo viên đọc toàn bộ góp ý của học viên trong các lớp đang chọn
  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("student_id, class_id, profiles(id, full_name)")
    .in("class_id", classIds);

  const memberNameById = new Map<string, string>([
    [user.id, profile.full_name],
  ]);
  for (const row of enrollments ?? []) {
    const p = row.profiles as unknown as {
      id: string;
      full_name: string;
    } | null;
    if (p) {
      memberNameById.set(p.id, p.full_name);
    }
  }

  const allUserIds = Array.from(memberNameById.keys());
  const { data: avatarRows } = await supabase
    .from("user_avatars")
    .select("user_id, config")
    .in("user_id", allUserIds);

  const teacherAvatarRow = (avatarRows ?? []).find(
    (r) => r.user_id === user.id
  );
  const adminMap = parseTeacherFeedbackAdminMap(teacherAvatarRow?.config);

  const items: Room3DFeedbackItem[] = [];
  for (const row of avatarRows ?? []) {
    const entries = parseFallbackFeedbackEntries(row.config);
    for (const e of entries) {
      if (!classCodeById.has(e.classId)) continue;
      if (adminMap[e.id]?.deleted) continue;
      items.push({
        id: e.id,
        classId: e.classId,
        classCode: classCodeById.get(e.classId) ?? "",
        authorId: row.user_id,
        authorName: memberNameById.get(row.user_id) ?? "Học viên",
        authorRole: e.authorRole,
        category: e.category,
        rating: e.rating,
        contextBadge: e.contextBadge,
        content: e.content,
        status: adminMap[e.id]?.status ?? "new",
        teacherNote: adminMap[e.id]?.teacherNote ?? null,
        createdAt: e.createdAt,
      });
    }
  }

  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    ok: true,
    items,
    stats: computeRoom3DFeedbackStats(items),
  };
}

export interface UpdateFeedbackStatusResult {
  ok: boolean;
  error?: string;
}

/**
 * Giáo viên đổi trạng thái xử lý (`new` -> `planned` -> `done`) hoặc ghi phản hồi cho học viên.
 */
export async function updateRoom3DFeedbackStatusAction(params: {
  feedbackId: string;
  classId: string;
  status: Room3DFeedbackStatus;
  teacherNote?: string | null;
}): Promise<UpdateFeedbackStatusResult> {
  if (!isValidFeedbackStatus(params.status)) {
    return { ok: false, error: "Trạng thái không hợp lệ." };
  }

  const trimmedNote = params.teacherNote?.trim() ?? "";
  if (trimmedNote.length > 500) {
    return { ok: false, error: "Ghi chú tối đa 500 ký tự." };
  }
  if (
    trimmedNote.length > 0 &&
    !checkEducationalContent(trimmedNote).isAppropriate
  ) {
    return { ok: false, error: EDUCATIONAL_MODERATION_WARNING };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Vui lòng đăng nhập lại." };

  const { data: cls } = await supabase
    .from("classes")
    .select("id, teacher_id")
    .eq("id", params.classId)
    .maybeSingle();

  if (!cls || cls.teacher_id !== user.id) {
    return {
      ok: false,
      error: "Chỉ giáo viên phụ trách lớp mới có quyền duyệt góp ý.",
    };
  }

  const cleanNote = trimmedNote.length > 0 ? trimmedNote : null;
  const nowIso = new Date().toISOString();

  const { error: updateErr } = await supabase
    .from("room3d_feedbacks")
    .update({
      status: params.status,
      teacher_note: cleanNote,
      updated_at: nowIso,
    })
    .eq("id", params.feedbackId)
    .eq("class_id", params.classId);

  if (!updateErr) {
    revalidatePath(`/teacher/classes/${params.classId}`);
    return { ok: true };
  }

  if (!isMissingFeedbackTableError(updateErr)) {
    return { ok: false, error: "Không cập nhật được trạng thái góp ý." };
  }

  // Fallback ghi trạng thái & lời nhắn phản hồi vào `user_avatars.config` của Giáo viên
  const { data: teacherAvatar } = await supabase
    .from("user_avatars")
    .select("config")
    .eq("user_id", user.id)
    .maybeSingle();

  const base =
    teacherAvatar?.config &&
    typeof teacherAvatar.config === "object" &&
    !Array.isArray(teacherAvatar.config)
      ? { ...(teacherAvatar.config as Record<string, unknown>) }
      : {};

  const adminMap = parseTeacherFeedbackAdminMap(base);
  adminMap[params.feedbackId] = {
    ...adminMap[params.feedbackId],
    status: params.status,
    teacherNote: cleanNote,
  };

  const { error: fbErr } = await supabase.from("user_avatars").upsert(
    {
      user_id: user.id,
      config: {
        ...base,
        [FALLBACK_FEEDBACK_ADMIN_KEY]: adminMap,
      } as unknown as Json,
      updated_at: nowIso,
    },
    { onConflict: "user_id" }
  );

  if (fbErr) {
    return { ok: false, error: "Không lưu được trạng thái góp ý." };
  }

  revalidatePath(`/teacher/classes/${params.classId}`);
  return { ok: true };
}

/**
 * Xóa một góp ý (tương thích trực tiếp với `<ConfirmDialog>`):
 * - Chính chủ xóa góp ý của mình, hoặc giáo viên phụ trách lớp xóa góp ý trong lớp mình.
 */
export async function deleteRoom3DFeedbackAction(params: {
  feedbackId: string;
  classId: string;
  authorId: string;
}): Promise<UpdateFeedbackStatusResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Vui lòng đăng nhập lại." };

  const { data: cls } = await supabase
    .from("classes")
    .select("id, teacher_id")
    .eq("id", params.classId)
    .maybeSingle();

  const isClassTeacher = Boolean(cls && cls.teacher_id === user.id);
  const isAuthor = params.authorId === user.id;
  if (!isClassTeacher && !isAuthor) {
    return { ok: false, error: "Bạn không có quyền xóa góp ý này." };
  }

  const { error: delErr } = await supabase
    .from("room3d_feedbacks")
    .delete()
    .eq("id", params.feedbackId);

  if (!delErr) {
    revalidatePath(`/teacher/classes/${params.classId}`);
    return { ok: true };
  }

  if (!isMissingFeedbackTableError(delErr)) {
    return { ok: false, error: "Không xóa được góp ý." };
  }

  const nowIso = new Date().toISOString();

  // Fallback xóa: nếu là chính chủ thì rút khỏi mảng của mình; nếu là GV xóa bài của HS thì đánh dấu `deleted: true` trong adminMap của GV
  if (isAuthor) {
    const { data: myAvatar } = await supabase
      .from("user_avatars")
      .select("config")
      .eq("user_id", user.id)
      .maybeSingle();
    const base =
      myAvatar?.config &&
      typeof myAvatar.config === "object" &&
      !Array.isArray(myAvatar.config)
        ? { ...(myAvatar.config as Record<string, unknown>) }
        : {};
    const remaining = parseFallbackFeedbackEntries(base).filter(
      (e) => e.id !== params.feedbackId
    );
    await supabase.from("user_avatars").upsert(
      {
        user_id: user.id,
        config: {
          ...base,
          [FALLBACK_FEEDBACK_ITEMS_KEY]: remaining,
        } as unknown as Json,
        updated_at: nowIso,
      },
      { onConflict: "user_id" }
    );
  } else if (isClassTeacher) {
    const { data: teacherAvatar } = await supabase
      .from("user_avatars")
      .select("config")
      .eq("user_id", user.id)
      .maybeSingle();
    const base =
      teacherAvatar?.config &&
      typeof teacherAvatar.config === "object" &&
      !Array.isArray(teacherAvatar.config)
        ? { ...(teacherAvatar.config as Record<string, unknown>) }
        : {};
    const adminMap = parseTeacherFeedbackAdminMap(base);
    adminMap[params.feedbackId] = {
      ...adminMap[params.feedbackId],
      deleted: true,
    };
    await supabase.from("user_avatars").upsert(
      {
        user_id: user.id,
        config: {
          ...base,
          [FALLBACK_FEEDBACK_ADMIN_KEY]: adminMap,
        } as unknown as Json,
        updated_at: nowIso,
      },
      { onConflict: "user_id" }
    );
  }

  revalidatePath(`/teacher/classes/${params.classId}`);
  return { ok: true };
}
