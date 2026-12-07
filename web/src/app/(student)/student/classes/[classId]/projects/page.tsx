import { FolderUp } from "lucide-react";

import { StudioFadeIn } from "@/components/motion/studio-motion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getMyDriveLink } from "@/lib/actions/drive-link";
import { requireRole } from "@/lib/get-profile";
import { createClient } from "@/lib/supabase/server";

import { DriveLinkForm } from "../../../drive-link-form";
import { ProjectEditor, type ProjectData } from "./project-editor";

export const metadata = { title: "Sản phẩm của tôi — CodeLuma" };

export default async function StudentClassProjectsPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const profile = await requireRole("student");
  const supabase = await createClient();

  // Lớp đã được layout xác thực là lớp của em này rồi.
  const [{ data: project }, driveUrl] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .eq("class_id", classId)
      .eq("student_id", profile.id)
      .maybeSingle(),
    getMyDriveLink(),
  ]);

  return (
    <div className="space-y-6">
      <StudioFadeIn>
        <Card>
          <CardHeader className="flex flex-row items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-400/15 dark:text-emerald-300">
              <FolderUp className="size-5" />
            </span>
            <div className="min-w-0 space-y-1">
              <CardTitle className="text-base font-semibold">
                Thư mục Google Drive nộp bài
              </CardTitle>
              <CardDescription>
                Em sẽ tải tất cả bài tập (CP1, CP2, SPCK) vào đây. Giáo viên và
                các bạn sẽ theo dõi tại đường dẫn này.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <DriveLinkForm initialUrl={driveUrl} />
          </CardContent>
        </Card>
      </StudioFadeIn>

      <StudioFadeIn delay={0.06}>
        <Card>
          <ProjectEditor
            classId={classId}
            project={(project as ProjectData | null) ?? null}
          />
        </Card>
      </StudioFadeIn>
    </div>
  );
}
