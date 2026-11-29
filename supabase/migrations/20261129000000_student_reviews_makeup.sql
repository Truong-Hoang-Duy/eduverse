-- Vắng nhưng ĐÃ HỌC BÙ (yêu cầu user 2026-11-29): học viên nghỉ có phép rồi
-- học bù vào ngày khác — không cần nhận xét buổi đó, nhưng khi tổng kết
-- (checkpoint, cuối khóa) AI phải viết "có xin phép nghỉ học và đã đi học bù
-- đầy đủ" thay vì coi như vắng thường.
--
-- THÊM cột → an toàn dán TRƯỚC khi deploy code (giống 20260726000000).
-- Mặc định false = vắng thường. CHECK: chỉ được học bù khi đã đánh vắng.
alter table public.student_reviews
  add column if not exists is_makeup_done boolean not null default false;

alter table public.student_reviews
  drop constraint if exists student_reviews_makeup_requires_absent;
alter table public.student_reviews
  add constraint student_reviews_makeup_requires_absent
    check (not is_makeup_done or is_absent);
