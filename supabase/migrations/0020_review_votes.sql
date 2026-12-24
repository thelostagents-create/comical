-- Likes and dislikes on reviews. A review is either a comic rating (ratings)
-- or someone's movie or show (watch_titles). Run after 0019. Safe to run twice.

create table if not exists public.review_votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating_id uuid references public.ratings (id) on delete cascade,
  watch_title_id uuid references public.watch_titles (id) on delete cascade,
  value smallint not null check (value in (1, -1)),
  created_at timestamptz not null default now(),
  check ((rating_id is null) <> (watch_title_id is null)),
  unique (user_id, rating_id),
  unique (user_id, watch_title_id)
);

create index if not exists review_votes_rating_idx on public.review_votes (rating_id);
create index if not exists review_votes_title_idx on public.review_votes (watch_title_id);

alter table public.review_votes enable row level security;

-- Looking up the title applies its own row security, so votes on a private
-- journal stay as hidden as the journal.
drop policy if exists "votes are readable" on public.review_votes;
create policy "votes are readable"
  on public.review_votes for select
  to authenticated
  using (watch_title_id is null or exists (select 1 from public.watch_titles t where t.id = watch_title_id));

-- You can vote on reviews you can see, except your own.
drop policy if exists "users add their own votes" on public.review_votes;
create policy "users add their own votes"
  on public.review_votes for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and not exists (select 1 from public.profiles p where p.id = auth.uid() and (p.is_muted or p.is_banned))
    and (
      exists (select 1 from public.ratings r where r.id = rating_id and r.user_id <> auth.uid())
      or exists (select 1 from public.watch_titles t where t.id = watch_title_id and t.user_id <> auth.uid())
    )
  );

drop policy if exists "users change their own votes" on public.review_votes;
create policy "users change their own votes"
  on public.review_votes for update
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and not exists (select 1 from public.profiles p where p.id = auth.uid() and (p.is_muted or p.is_banned))
    and (
      exists (select 1 from public.ratings r where r.id = rating_id and r.user_id <> auth.uid())
      or exists (select 1 from public.watch_titles t where t.id = watch_title_id and t.user_id <> auth.uid())
    )
  );

drop policy if exists "users remove their own votes" on public.review_votes;
create policy "users remove their own votes"
  on public.review_votes for delete
  to authenticated
  using (user_id = auth.uid());
