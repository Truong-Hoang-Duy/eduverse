import { requireRole } from "@/lib/get-profile";
import { createClient } from "@/lib/supabase/server";

import { StudentGuideView } from "./student-guide-view";

export const metadata = { title: "Hướng dẫn nộp sản phẩm — CodeLuma" };

/**
 * Trang Hướng dẫn CHUNG cho tất cả các lớp (không phụ thuộc `classId`):
 * - Mặc định mở Video hướng dẫn nhập SPCK cố định vừa khít màn hình, không cuộn trang.
 * - `?tab=steps` mở thẳng 4 bước kỹ thuật (GitHub · Drive · Deploy · Ảnh).
 */
export default async function StudentSharedGuidePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [profile, sp] = await Promise.all([
    requireRole("student"),
    searchParams,
  ]);

  const supabase = await createClient();
  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("class_id")
    .eq("student_id", profile.id)
    .order("joined_at", { ascending: false })
    .limit(1);

  const newestClassId = enrollments?.[0]?.class_id ?? null;
  const initialTab = sp.tab === "steps" ? "steps" : "video";

  return (
    <StudentGuideView
      initialTab={initialTab}
      productHref={
        newestClassId ? `/student/classes/${newestClassId}/projects` : undefined
      }
    />
  );
}
