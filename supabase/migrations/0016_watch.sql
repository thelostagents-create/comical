-- The TV tab: each person's movies and shows, plus the episodes they've
-- watched. Titles are copied from OMDb when added; episode lists are read
-- live from OMDb, so only the watched ones are stored.
-- Safe to run more than once, including after the earlier TMDB version.

create table if not exists public.watch_titles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  imdb_id text not null,
  kind text not null check (kind in ('movie', 'tv')),
  title text not null,
  poster_url text,
  year text,
  overview text not null default '',
  episode_count integer,
  -- {"1": 9, "2": 10}: OMDb has no total, so it is added up from each season.
  season_episodes jsonb not null default '{}',
  status text not null default 'plan_to_watch'
    check (status in ('plan_to_watch', 'watching', 'completed', 'dropped')),
  rating smallint check (rating between 1 and 5),
  added_at timestamptz not null default now(),
  unique (user_id, kind, imdb_id)
);

do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'watch_titles' and column_name = 'tmdb_id') then
    alter table public.watch_titles rename column tmdb_id to imdb_id;
    alter table public.watch_titles alter column imdb_id type text;
  end if;
end $$;

alter table public.watch_titles add column if not exists season_episodes jsonb not null default '{}';

alter table public.watch_titles enable row level security;

create table if not exists public.watched_episodes (
  title_id uuid not null references public.watch_titles (id) on delete cascade,
  season integer not null,
  episode integer not null,
  watched_at timestamptz not null default now(),
  primary key (title_id, season, episode)
);

alter table public.watched_episodes enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'watch_titles') then
    create policy "users manage their own watch list"
      on public.watch_titles for all
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'watched_episodes') then
    create policy "users manage their own watched episodes"
      on public.watched_episodes for all
      using (exists (select 1 from public.watch_titles t where t.id = title_id and t.user_id = auth.uid()))
      with check (exists (select 1 from public.watch_titles t where t.id = title_id and t.user_id = auth.uid()));
  end if;
end $$;
