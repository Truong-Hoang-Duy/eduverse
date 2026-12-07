import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { requireRole } from "@/lib/get-profile";
import { createClient } from "@/lib/supabase/server";

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const profile = await requireRole("student");
  const supabase = await createClient();

  // Lấy toàn bộ lớp thật của học viên (mới nhất lên đầu) để Header luôn chọn đúng lớp
  // và tự bỏ qua ID lớp cũ trong sessionStorage nếu giáo viên vừa chuyển lớp cho em.
  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("class_id")
    .eq("student_id", profile.id)
    .order("joined_at", { ascending: false });

  const studentClassIds = (enrollments ?? []).map((e) => e.class_id);

  return (
    <AppShell profile={profile} studentClassIds={studentClassIds}>
      {children}
    </AppShell>
  );
}
