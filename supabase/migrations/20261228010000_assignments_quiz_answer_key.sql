-- Đáp án trắc nghiệm của đề Checkpoint (Buổi 5, 9...) — VD "1B 2A 3B 4A 5C 6A 7B 8B 9B 10D".
-- File đề PDF KHÔNG in đáp án, nên trước đây AI phải tự giải ở MỖI lượt chấm (mỗi em
-- một lượt → có thể lệch đáp án giữa các em). Lưu một lần ở đề để mọi em chấm cùng chuẩn.
--
-- CỘT RIÊNG chứ KHÔNG nhét vào `instructions`: trang công khai /checkpoints/[id] và
-- /d/<slug> hiển thị `instructions` cho học viên. RLS `assignments_teacher_all` sẵn có
-- chỉ cho GV của khóa đọc cột này; các trang công khai dùng admin client nhưng chọn
-- cột tường minh và KHÔNG được thêm cột này vào.
--
-- Cột nullable → dán TRƯỚC hoặc SAU deploy đều an toàn (code bỏ qua nếu thiếu cột).
alter table public.assignments
  add column if not exists quiz_answer_key text;

alter table public.assignments
  drop constraint if exists assignments_quiz_answer_key_length;
alter table public.assignments
  add constraint assignments_quiz_answer_key_length
  check (quiz_answer_key is null or char_length(quiz_answer_key) <= 2000);
