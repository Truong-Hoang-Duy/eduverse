import { Code2, PlayCircle } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { StudioFadeIn } from "@/components/motion/studio-motion";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/get-profile";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Sản phẩm — CodeLuma" };

/**
 * Học viên đăng nhập vào `/student` → đi thẳng vào trang Sản phẩm của lớp mới nhất
 * (không còn dừng ở trang danh sách lớp trung gian). Nếu em có ≥2 lớp, ô chọn chuyển
 * lớp sẽ tự hiện ngay trên thanh tiêu đề của lớp học.
 */
export default async function StudentHomePage() {
  const profile = await requireRole("student");
  const supabase = await createClient();

  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("class_id")
    .eq("student_id", profile.id)
    .order("joined_at", { ascending: false })
    .limit(1);

  const newestClassId = enrollments?.[0]?.class_id;
  if (newestClassId) {
    redirect(`/student/classes/${newestClassId}/projects`);
  }

  return (
    <StudioFadeIn>
      <div className="glass-card mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-14 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/empty-studio-blueprint.jpg"
          alt="Sẵn sàng bắt đầu lớp học"
          className="animate-studio-float mb-5 size-36 rounded-2xl object-cover shadow-md ring-1 ring-border/60"
        />
        <h1 className="text-xl font-bold tracking-tight">
          Xin chào, {profile.full_name}!
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          Em chưa được thêm vào lớp học nào. Hãy nhắn giáo viên để được thêm vào
          lớp, trong lúc chờ em có thể xem trước video hướng dẫn hoặc mở Sổ tay
          Code nhé.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/student/guide">
              <PlayCircle className="size-4" />
              <span>Xem video hướng dẫn</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/student/snippets">
              <Code2 className="size-4" />
              <span>Mở Sổ tay Code</span>
            </Link>
          </Button>
        </div>
      </div>
    </StudioFadeIn>
  );
}
