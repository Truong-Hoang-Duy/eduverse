-- Bảng Đánh Giá Năng Lực (9 tiêu chí ĐNL + điểm Demo/Kiến thức + Thư MindX) của
-- Buổi 5, 9, 14. Trước đây CHỈ lưu ở localStorage (`eduverse_rubric_*`) nên mất khi
-- đổi trình duyệt/thiết bị/địa chỉ (localhost ↔ production) hoặc xóa dữ liệu trình
-- duyệt — mở lại chỉ thấy bảng mặc định 7.0 điểm, 0/9 nhận xét.
--
-- THÊM cột nullable → an toàn dán TRƯỚC hoặc SAU khi deploy code; RLS của
-- student_reviews đã phủ cột mới. Code bỏ qua cột này (vẫn giữ localStorage) nếu
-- DB live chưa áp migration.
alter table public.student_reviews
  add column if not exists final_evaluation jsonb;
