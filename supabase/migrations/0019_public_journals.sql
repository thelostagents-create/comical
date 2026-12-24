-- Journals on profiles, each with a switch to hide it. The TV tables were
-- readable only by their owner; other signed-in people can now read them
-- unless the owner turns their TV journal off. Run after 0018. Safe to run twice.

alter table public.profiles add column if not exists comic_journal_public boolean not null default true;
alter table public.profiles add column if not exists tv_journal_public boolean not null default true;
-- null: not saved yet (still only in the browser). '': no cover.
alter table public.profiles add column if not exists journal_cover_url text;
alter table public.profiles add column if not exists tv_journal_cover_url text;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and policyname = 'shared tv lists are readable') then
    create policy "shared tv lists are readable"
      on public.watch_titles for select
      to authenticated
      using (exists (select 1 from public.profiles p where p.id = user_id and p.tv_journal_public));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and policyname = 'shared watched episodes are readable') then
    -- Row security applies inside this too, so it follows the title's visibility.
    create policy "shared watched episodes are readable"
      on public.watched_episodes for select
      to authenticated
      using (exists (select 1 from public.watch_titles t where t.id = title_id));
  end if;
end $$;
