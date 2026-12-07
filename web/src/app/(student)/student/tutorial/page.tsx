import { redirect } from "next/navigation";

/** Video hướng dẫn nhập sản phẩm giờ hợp nhất tại trang chung `/student/guide`. */
export default function LegacyStudentTutorialRedirect() {
  redirect("/student/guide");
}
