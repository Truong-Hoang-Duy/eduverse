-- 1. Nới giới hạn cột `projects.features` để cho phép nhập đoạn mô tả chức năng
--    dài qua ô Textarea (yêu cầu 2026-12-06):
--    - Tối đa 30 dòng/chức năng (trước: 15)
--    - Mỗi chức năng tối đa 5.000 ký tự (trước: 80)
--    - Tổng số ký tự toàn bộ chức năng tối đa 5.000 ký tự
--    Con số KHỚP `web/src/lib/project-limits.ts`.
--
-- 2. Cho phép xóa bình luận (`project_comments`):
--    - Người viết bình luận tự xóa được bình luận của mình (`author_id = auth.uid()`).
--    - Giáo viên dạy lớp chứa sản phẩm đó xóa được mọi bình luận trong lớp
--      (`public.is_teacher_of_class(p.class_id)`), đảo ngược giới hạn chỉ-tác-giả
--      ở `20260721000000_comment_delete_author_only.sql`.
--
-- Cả 2 thay đổi đều là NỚI quyền / NỚI giới hạn → an toàn dán TRƯỚC khi deploy code.

create or replace function public.total_text_length(arr text[])
returns int
language sql
immutable
as $$
  select coalesce(sum(length(x)), 0)::int from unnest(arr) as x;
$$;

alter table public.projects
  drop constraint if exists projects_features_within_limits;

alter table public.projects
  add constraint projects_features_within_limits
  check (
    coalesce(array_length(features, 1), 0) <= 30
    and public.max_text_length(features) <= 5000
    and public.total_text_length(features) <= 5000
  );

drop policy if exists "project_comments_delete_own" on public.project_comments;
drop policy if exists "project_comments_delete" on public.project_comments;

create policy "project_comments_delete" on public.project_comments for delete
  using (
    author_id = auth.uid()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and public.is_teacher_of_class(p.class_id)
    )
  );

-- Để Supabase Realtime gửi đủ cột `project_id` khi DELETE (client đang lọc theo project_id).
alter table public.project_comments replica identity full;
