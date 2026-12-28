import { Sparkles } from "lucide-react";

import { StudioFadeIn } from "@/components/motion/studio-motion";
import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  extractAttachmentPaths,
  getDisplayFileName,
} from "@/lib/assignment-utils";
import { sortCoursesByRoadmap } from "@/lib/course-sort";
import { createClient } from "@/lib/supabase/server";

import { AssignmentForm } from "./assignment-form";
import { GradingTabs } from "./grading-tabs";
import {
  GradingTool,
  type AssignmentChoice,
  type CourseChoice,
} from "./grading-tool";
import { LmsHomeworkQueuePanel } from "./lms-homework-queue-panel";
import { SavedAssignments, type SavedAssignment } from "./saved-assignments";

export const metadata = { title: "Chấm bài — CodeLuma" };
export const maxDuration = 60;

interface AssignmentRow {
  id: string;
  course_id: string;
  session_number: number;
  title: string;
  spec_file_path: string | null;
  instructions: string | null;
}

export default async function AssignmentsPage() {
  const supabase = await createClient();

  const [{ data: coursesData }, { data: assignmentsData }] = await Promise.all([
    supabase.from("courses").select("id, code, name").order("code"),
    supabase
      .from("assignments")
      .select(
        "id, course_id, session_number, title, spec_file_path, instructions"
      )
      .order("session_number"),
  ]);

  const courses = sortCoursesByRoadmap((coursesData ?? []) as CourseChoice[]);
  const assignments = (assignmentsData ?? []) as AssignmentRow[];

  // Đáp án trắc nghiệm đọc RIÊNG: DB chưa áp migration 20261228010000 thì lỗi
  // cột → bỏ qua, trang vẫn chạy (ô đáp án hiện trống).
  const { data: quizKeyRows } = await supabase
    .from("assignments")
    .select("id, quiz_answer_key");
  const quizKeyById = new Map(
    (quizKeyRows ?? []).map((r) => [r.id, r.quiz_answer_key])
  );

  const savedAssignments: SavedAssignment[] = assignments.map((a) => {
    const attPaths = extractAttachmentPaths(a.instructions, null);
    return {
      id: a.id,
      courseId: a.course_id,
      sessionNumber: a.session_number,
      title: a.title,
      specFilePath: a.spec_file_path,
      specFileName: a.spec_file_path
        ? getDisplayFileName(a.spec_file_path)
        : undefined,
      attachmentCount: attPaths.length,
      attachmentNames: attPaths.map(getDisplayFileName),
      quizAnswerKey: quizKeyById.get(a.id) ?? null,
    };
  });

  const assignmentChoices: AssignmentChoice[] = assignments.map((a) => ({
    id: a.id,
    courseId: a.course_id,
    courseCode: courses.find((c) => c.id === a.course_id)?.code ?? "",
    sessionNumber: a.session_number,
    title: a.title,
  }));

  return (
    <div className="space-y-8">
      <StudioFadeIn className="space-y-4">
        <PageHeader
          eyebrow={
            <>
              <Sparkles className="size-3" />
              Trợ lý AI chấm bài
            </>
          }
          title="Chấm bài"
          description="Chấm bài tập hàng ngày — chọn khóa và đề, tải file bài làm lên"
          action={
            courses.length > 0 ? (
              <AssignmentForm
                courses={courses}
                existingAssignments={savedAssignments}
              />
            ) : null
          }
        />
        <GradingTabs />
      </StudioFadeIn>

      {courses.length === 0 ? (
        <>
          <LmsHomeworkQueuePanel
            courses={courses}
            assignments={assignmentChoices}
          />
          <div className="glass-card border-dashed p-10 text-center">
            <p className="font-semibold">Chưa có khóa học nào</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Tạo khóa học trong trang Lớp học trước.
            </p>
          </div>
        </>
      ) : (
        <StudioFadeIn delay={0.05} className="space-y-8">
          <LmsHomeworkQueuePanel
            courses={courses}
            assignments={assignmentChoices}
          />
          <Card>
            <CardHeader className="flex flex-row items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/20 dark:bg-primary/20">
                <Sparkles className="size-5" />
              </span>
              <div className="min-w-0 space-y-0.5">
                <CardTitle className="text-base font-semibold">
                  Chấm bài làm bằng AI
                </CardTitle>
                <CardDescription>
                  Kết quả chỉ hiện để copy, file bài làm không lưu lên hệ thống
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <GradingTool courses={courses} assignments={assignmentChoices} />
            </CardContent>
          </Card>

          <SavedAssignments courses={courses} assignments={savedAssignments} />
        </StudioFadeIn>
      )}
    </div>
  );
}
