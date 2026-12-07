-- Ghi chú riêng của giáo viên về từng học viên trong buổi học (khi các ô tích chọn
-- chưa bao hàm hết — VD: em làm thêm giao diện, hôm nay hơi mệt, quên chuột...).
-- Trước đây chỉ lưu tạm ở localStorage nên không đồng bộ được sang buổi hiện tại
-- khi dùng "Áp nhận xét giống buổi trước cho CẢ LỚP" và không lưu bền vững theo DB.
--
-- THÊM cột nullable → an toàn dán TRƯỚC khi deploy code; code cũng có fallback
-- tự động nếu DB chưa kịp áp migration này.
alter table public.student_reviews
  add column if not exists student_note text;
