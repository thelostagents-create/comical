-- Private blurbs. Their text is kept here, where only the writer can read it,
-- and left empty on the rating or title, which others can see.
-- Run after 0017. Safe to run twice.

create table if not exists public.private_blurbs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating_id uuid unique references public.ratings (id) on delete cascade,
  watch_title_id uuid unique references public.watch_titles (id) on delete cascade,
  review text not null,
  updated_at timestamptz not null default now(),
  check ((rating_id is null) <> (watch_title_id is null))
);

alter table public.private_blurbs enable row level security;

drop policy if exists "only the writer" on public.private_blurbs;
create policy "only the writer"
  on public.private_blurbs for all
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (
      exists (select 1 from public.ratings r where r.id = rating_id and r.user_id = auth.uid())
      or exists (select 1 from public.watch_titles t where t.id = watch_title_id and t.user_id = auth.uid())
    )
  );
