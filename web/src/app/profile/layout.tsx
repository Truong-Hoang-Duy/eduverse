import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { requireProfile } from "@/lib/get-profile";
import { createClient } from "@/lib/supabase/server";

/**
 * Khung app tách khỏi page (giống (teacher)/(student)) để loading.tsx có chỗ
 * bám: nếu AppShell nằm trong page thì khung xương sẽ nháy ra một trang trần
 * không nav, tệ hơn là không có gì.
 */
export default async function ProfileLayout({
  children,
}: {
  children: ReactNode;
}) {
  const profile = await requireProfile();

  let studentClassIds: string[] = [];
  if (profile.role === "student") {
    const supabase = await createClient();
    const { data: enrollments } = await supabase
      .from("enrollments")
      .select("class_id")
      .eq("student_id", profile.id)
      .order("joined_at", { ascending: false });
    studentClassIds = (enrollments ?? []).map((e) => e.class_id);
  }

  return (
    <AppShell profile={profile} studentClassIds={studentClassIds}>
      {children}
    </AppShell>
  );
}
