-- The TV tab: each person's movies and shows, plus the episodes they've
-- watched. Titles are copied from TMDB when added; episode lists are read
-- live from TMDB, so only the watched ones are stored.

create table public.watch_titles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  tmdb_id integer not null,
  kind text not null check (kind in ('movie', 'tv')),
  title text not null,
  poster_url text,
  year text,
  overview text not null default '',
  episode_count integer,
  status text not null default 'plan_to_watch'
    check (status in ('plan_to_watch', 'watching', 'completed', 'dropped')),
  rating smallint check (rating between 1 and 5),
  added_at timestamptz not null default now(),
  unique (user_id, kind, tmdb_id)
);

alter table public.watch_titles enable row level security;

create policy "users manage their own watch list"
  on public.watch_titles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table public.watched_episodes (
  title_id uuid not null references public.watch_titles (id) on delete cascade,
  season integer not null,
  episode integer not null,
  watched_at timestamptz not null default now(),
  primary key (title_id, season, episode)
);

alter table public.watched_episodes enable row level security;

create policy "users manage their own watched episodes"
  on public.watched_episodes for all
  using (exists (select 1 from public.watch_titles t where t.id = title_id and t.user_id = auth.uid()))
  with check (exists (select 1 from public.watch_titles t where t.id = title_id and t.user_id = auth.uid()));
