import { redirect } from "next/navigation";

/**
 * Chức năng học viên tự đăng ký đã tắt — tài khoản được giáo viên tạo sẵn.
 * Chuyển hướng mọi truy cập cũ về trang đăng nhập.
 */
export default function SignupRedirectPage() {
  redirect("/login");
}
