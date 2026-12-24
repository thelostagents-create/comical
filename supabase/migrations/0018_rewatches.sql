-- How many times a movie or whole show has been watched again, counted in the
-- TV Journal's minutes. Run after 0017_tv_journal.sql. Safe to run twice.

alter table public.watch_titles
  add column if not exists rewatches integer not null default 0 check (rewatches >= 0);
