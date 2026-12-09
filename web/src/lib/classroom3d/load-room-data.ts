import "server-only";

import { notFound } from "next/navigation";

import type { CommentItem } from "@/components/gallery/comment-section";
import { driveLinksOfStudents } from "@/lib/actions/drive-link";
import {
  computeProjectReadiness,
  getCourseTrackTheme,
} from "@/lib/course-theme";
import { requireRole } from "@/lib/get-profile";
import { createClient } from "@/lib/supabase/server";

import {
  computeClassroomUnlocks,
  defaultAvatarForUser,
  sanitizeAvatarConfig,
} from "./avatar";
import { isRoom3DEnabledForClass } from "./room-access";
import type {
  AchievementProgress,
  ClassroomProjectItem,
  ClassroomRoomData,
  ClassroomRosterMember,
  ClassroomSessionTopic,
} from "./types";

interface ClassRow {
  id: string;
  class_code: string;
  description: string | null;
  teacher_id: string;
  courses: { code: string; name: string } | null;
  profiles: { id: string; full_name: string; username: string | null } | null;
}

interface EnrollmentRow {
  student_id: string;
  profiles: { id: string; full_name: string; username: string | null } | null;
}

interface ProjectDbRow {
  id: string;
  student_id: string;
  name: string;
  description: string | null;
  features: string[];
  image_urls: string[];
  repo_url: string | null;
  demo_url: string | null;
  extra_notes: string | null;
  updated_at: string;
  profiles: { full_name: string } | null;
}

interface CommentDbRow {
  id: string;
  project_id: string;
  content: string;
  author_id: string;
  created_at: string;
  profiles: { full_name: string } | null;
}

/**
 * Nạp toàn bộ dữ liệu thật của lớp học cho thế giới 3D ở phía Server:
 * - Siết phân quyền chặt: giáo viên phải là chủ lớp (`teacher_id`), học viên phải thuộc `enrollments`.
 * - Đọc song song: thông tin lớp, sĩ số, sản phẩm thật + bình luận, link Drive, buổi học gần nhất & avatar 3D.
 * - Có fallback tự động nếu bảng `user_avatars` chưa áp migration.
 */
export async function loadClassroom3DData(
  classId: string,
  expectedRole: "teacher" | "student"
): Promise<ClassroomRoomData> {
  const profile = await requireRole(expectedRole);
  const supabase = await createClient();

  const [
    { data: classData },
    { data: enrollmentsData },
    { data: projectsData },
    { data: sessionsData },
  ] = await Promise.all([
    supabase
      .from("classes")
      .select(
        "id, class_code, description, teacher_id, courses(code, name), profiles!classes_teacher_id_fkey(id, full_name, username)"
      )
      .eq("id", classId)
      .single(),
    supabase
      .from("enrollments")
      .select("student_id, profiles(id, full_name, username)")
      .eq("class_id", classId)
      .order("joined_at", { ascending: true }),
    supabase
      .from("projects")
      .select(
        "id, student_id, name, description, features, image_urls, repo_url, demo_url, extra_notes, updated_at, profiles!projects_student_id_fkey(full_name)"
      )
      .eq("class_id", classId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("sessions")
      .select("session_number, title, content")
      .eq("class_id", classId)
      .order("session_number", { ascending: false })
      .limit(6),
  ]);

  if (!classData) {
    notFound();
  }

  const cls = classData as unknown as ClassRow;
  const enrollments = ((enrollmentsData ?? []) as unknown as EnrollmentRow[]).filter(
    (e) => e.profiles !== null
  );

  // Kiểm tra phân quyền lớp học rõ ràng (bổ trợ bên cạnh RLS ở tầng DB)
  if (expectedRole === "teacher" && cls.teacher_id !== profile.id) {
    notFound();
  }
  if (
    expectedRole === "student" &&
    !enrollments.some((e) => e.student_id === profile.id)
  ) {
    notFound();
  }

  const projectRows = (projectsData ?? []) as unknown as ProjectDbRow[];
  const projectIds = projectRows.map((p) => p.id);
  const studentIds = enrollments.map((e) => e.student_id);
  const allUserIds = Array.from(new Set([cls.teacher_id, ...studentIds]));

  const [driveLinks, commentsResult, avatarsResult] = await Promise.all([
    driveLinksOfStudents(studentIds),
    projectIds.length > 0
      ? supabase
          .from("project_comments")
          .select(
            "id, project_id, content, author_id, created_at, profiles!project_comments_author_id_fkey(full_name)"
          )
          .in("project_id", projectIds)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from("user_avatars")
      .select("user_id, config")
      .in("user_id", allUserIds),
  ]);

  const rawComments = (commentsResult.data ?? []) as unknown as CommentDbRow[];
  const commentsByProject = new Map<string, CommentItem[]>();
  const commentsGivenByUser = new Map<string, number>();

  for (const c of rawComments) {
    const list = commentsByProject.get(c.project_id) ?? [];
    list.push({
      id: c.id,
      content: c.content,
      authorId: c.author_id,
      authorName: c.profiles?.full_name ?? "Thành viên lớp",
      createdAt: c.created_at,
    });
    commentsByProject.set(c.project_id, list);

    // Chỉ tính góp ý tặng bạn khác (không tự tính tự bình luận bài mình)
    const ownerId = projectRows.find((p) => p.id === c.project_id)?.student_id;
    if (ownerId && ownerId !== c.author_id) {
      commentsGivenByUser.set(
        c.author_id,
        (commentsGivenByUser.get(c.author_id) ?? 0) + 1
      );
    }
  }

  const projects: ClassroomProjectItem[] = projectRows.map((p) => ({
    id: p.id,
    studentId: p.student_id,
    name: p.name,
    description: p.description,
    features: p.features,
    image_urls: p.image_urls,
    repo_url: p.repo_url,
    drive_url: driveLinks[p.student_id] ?? null,
    demo_url: p.demo_url,
    extra_notes: p.extra_notes,
    authorName: p.profiles?.full_name ?? "Học viên",
    updatedAt: p.updated_at,
    comments: commentsByProject.get(p.id) ?? [],
  }));

  const savedAvatarMap = new Map<string, unknown>();
  if (!avatarsResult.error && avatarsResult.data) {
    for (const row of avatarsResult.data) {
      savedAvatarMap.set(row.user_id, row.config);
    }
  }

  const buildProgressFor = (
    userId: string,
    role: "teacher" | "student"
  ): AchievementProgress => {
    if (role === "teacher") {
      return {
        hasDriveLink: true,
        projectReadinessPercent: 100,
        commentsGivenCount: 10,
        isTeacher: true,
      };
    }
    const myProject = projectRows.find((p) => p.student_id === userId);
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

    return {
      hasDriveLink: Boolean(driveLinks[userId]),
      projectReadinessPercent: readiness,
      commentsGivenCount: commentsGivenByUser.get(userId) ?? 0,
      isTeacher: false,
    };
  };

  const roster: ClassroomRosterMember[] = [];
  const teacherProgress = buildProgressFor(cls.teacher_id, "teacher");
  const teacherUnlocks = computeClassroomUnlocks(teacherProgress);
  const teacherDefault = defaultAvatarForUser(cls.teacher_id, "teacher");
  roster.push({
    userId: cls.teacher_id,
    fullName: cls.profiles?.full_name ?? "Thầy giáo",
    username: cls.profiles?.username ?? null,
    role: "teacher",
    avatar: sanitizeAvatarConfig(
      savedAvatarMap.get(cls.teacher_id),
      teacherDefault,
      teacherUnlocks
    ),
    badgeTitle: teacherUnlocks.badgeTitle,
  });

  for (const e of enrollments) {
    const stu = e.profiles!;
    const prog = buildProgressFor(stu.id, "student");
    const unlocks = computeClassroomUnlocks(prog);
    const fb = defaultAvatarForUser(stu.id, "student");
    roster.push({
      userId: stu.id,
      fullName: stu.full_name,
      username: stu.username,
      role: "student",
      avatar: sanitizeAvatarConfig(savedAvatarMap.get(stu.id), fb, unlocks),
      badgeTitle: unlocks.badgeTitle,
    });
  }

  const currentProgress = buildProgressFor(profile.id, expectedRole);
  const currentUnlocks = computeClassroomUnlocks(currentProgress);
  const currentDefault = defaultAvatarForUser(profile.id, expectedRole);
  const currentAvatar = sanitizeAvatarConfig(
    savedAvatarMap.get(profile.id),
    currentDefault,
    currentUnlocks
  );

  const trackTheme = getCourseTrackTheme(
    cls.courses?.code ?? cls.class_code,
    cls.courses?.name
  );

  const recentSessions: ClassroomSessionTopic[] = (sessionsData ?? [])
    .filter((s) => Boolean(s.title || s.content))
    .map((s) => ({
      sessionNumber: s.session_number,
      title: s.title ?? `Buổi ${s.session_number}`,
      content: s.content,
    }))
    .reverse();

  const room3DEnabledForStudents = isRoom3DEnabledForClass(
    savedAvatarMap.get(cls.teacher_id),
    cls.id
  );

  return {
    classId: cls.id,
    classCode: cls.class_code,
    classDescription: cls.description,
    courseCode: cls.courses?.code ?? cls.class_code,
    courseName: cls.courses?.name ?? "Lập trình",
    trackKey: trackTheme.key,
    backHref:
      expectedRole === "teacher"
        ? `/teacher/classes/${cls.id}`
        : `/student/classes/${cls.id}/projects`,
    room3DEnabledForStudents,
    currentUser: {
      userId: profile.id,
      fullName: profile.full_name,
      role: expectedRole,
      avatar: currentAvatar,
      unlocks: currentUnlocks,
      progress: currentProgress,
    },
    roster,
    projects,
    recentSessions,
  };
}
