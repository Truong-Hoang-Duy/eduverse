-- Bảng lưu góp ý & đề xuất cải tiến Thế giới Lớp học 3D CodeLuma từ học viên và giáo viên.
-- RLS chặt:
--   - Học viên chỉ đọc/tạo/xóa góp ý của chính mình trong lớp mình theo học.
--   - Giáo viên phụ trách lớp đọc toàn bộ góp ý của lớp, cập nhật trạng thái xử lý / phản hồi và xóa góp ý không phù hợp.
-- Lưu ý: Server Action có sẵn cơ chế fallback an toàn qua `user_avatars.config` nếu DB chưa kịp dán migration này.

create table if not exists public.room3d_feedbacks (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_role text not null default 'student'
    check (author_role in ('teacher', 'student')),
  category text not null default 'idea'
    check (category in ('idea', 'fishing_ocean', 'minigame', 'graphics', 'bug', 'other')),
  rating smallint not null default 5
    check (rating between 1 and 5),
  context_badge text
    check (context_badge is null or length(context_badge) <= 160),
  content text not null
    check (length(btrim(content)) between 3 and 800),
  status text not null default 'new'
    check (status in ('new', 'planned', 'done')),
  teacher_note text
    check (teacher_note is null or length(teacher_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_room3d_feedbacks_class_created
  on public.room3d_feedbacks (class_id, created_at desc);

create index if not exists idx_room3d_feedbacks_author_created
  on public.room3d_feedbacks (author_id, created_at desc);

alter table public.room3d_feedbacks enable row level security;

drop policy if exists "room3d_feedbacks_select" on public.room3d_feedbacks;
create policy "room3d_feedbacks_select"
on public.room3d_feedbacks
for select
to authenticated
using (
  author_id = auth.uid()
  or public.is_teacher_of_class(class_id)
);

drop policy if exists "room3d_feedbacks_insert" on public.room3d_feedbacks;
create policy "room3d_feedbacks_insert"
on public.room3d_feedbacks
for insert
to authenticated
with check (
  author_id = auth.uid()
  and (
    public.is_enrolled(class_id)
    or public.is_teacher_of_class(class_id)
  )
);

drop policy if exists "room3d_feedbacks_update_teacher" on public.room3d_feedbacks;
create policy "room3d_feedbacks_update_teacher"
on public.room3d_feedbacks
for update
to authenticated
using (public.is_teacher_of_class(class_id))
with check (public.is_teacher_of_class(class_id));

drop policy if exists "room3d_feedbacks_delete" on public.room3d_feedbacks;
create policy "room3d_feedbacks_delete"
on public.room3d_feedbacks
for delete
to authenticated
using (
  author_id = auth.uid()
  or public.is_teacher_of_class(class_id)
);
