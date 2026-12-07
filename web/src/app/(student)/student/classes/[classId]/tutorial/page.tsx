import { redirect } from "next/navigation";

/** Video hướng dẫn nhập sản phẩm giờ dùng CHUNG cho mọi lớp tại `/student/guide`. */
export default function LegacyClassTutorialRedirect() {
  redirect("/student/guide");
}
