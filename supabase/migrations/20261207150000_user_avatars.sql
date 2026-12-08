-- Cấu hình Avatar 3D cá nhân của giáo viên & học viên trong phòng học 3D CodeLuma.
-- RLS:
--   - Chính chủ được đọc/tạo/sửa avatar của mình.
--   - Học viên cùng lớp và giáo viên phụ trách lớp được đọc để hiển thị nhân vật của nhau.
-- Lưu ý: Code web có fallback tự động sang localStorage nếu DB chưa kịp áp migration này.

create table if not exists public.user_avatars (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_avatars enable row level security;

drop policy if exists "user_avatars_select" on public.user_avatars;
create policy "user_avatars_select"
on public.user_avatars
for select
to authenticated
using (
  user_id = auth.uid()
  or exists (
    -- Giáo viên đọc avatar của học viên trong lớp mình dạy
    select 1
    from public.enrollments e
    join public.classes c on c.id = e.class_id
    where e.student_id = user_avatars.user_id
      and c.teacher_id = auth.uid()
  )
  or exists (
    -- Học viên đọc avatar của giáo viên dạy lớp mình học
    select 1
    from public.enrollments e
    join public.classes c on c.id = e.class_id
    where e.student_id = auth.uid()
      and c.teacher_id = user_avatars.user_id
  )
  or exists (
    -- Học viên đọc avatar của bạn cùng lớp
    select 1
    from public.enrollments e_me
    join public.enrollments e_other on e_other.class_id = e_me.class_id
    where e_me.student_id = auth.uid()
      and e_other.student_id = user_avatars.user_id
  )
);

drop policy if exists "user_avatars_insert" on public.user_avatars;
create policy "user_avatars_insert"
on public.user_avatars
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "user_avatars_update" on public.user_avatars;
create policy "user_avatars_update"
on public.user_avatars
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());
