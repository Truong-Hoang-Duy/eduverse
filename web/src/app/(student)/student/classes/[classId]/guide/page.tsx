import { redirect } from "next/navigation";

/** Hướng dẫn giờ dùng CHUNG cho mọi lớp tại `/student/guide` — giữ redirect để link cũ không 404. */
export default function LegacyClassGuideRedirect() {
  redirect("/student/guide?tab=steps");
}
