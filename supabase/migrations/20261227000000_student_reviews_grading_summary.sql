-- Mô tả bài làm / kết quả từ mục Chấm bài AI hoặc ghi chú sản phẩm (Buổi 5, 9, 14).
-- Trước đây chỉ lưu tạm ở localStorage nên dễ bị mất sau khi bấm Lưu nhận xét (khi
-- localStorage đầy/chặn hoặc mở lại trên trình duyệt/thiết bị khác).
--
-- THÊM cột nullable → an toàn dán TRƯỚC hoặc SAU khi deploy code; code cũng có
-- fallback 0-downtime tự động qua `student_note` nếu DB chưa kịp áp migration này.
alter table public.student_reviews
  add column if not exists grading_summary text;
