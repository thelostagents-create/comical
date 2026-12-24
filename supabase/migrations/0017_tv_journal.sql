-- TV Journal: stars, a written blurb on each movie or show, when it was
-- finished, and its running time.
-- Run after 0016_watch.sql. Safe to run more than once.

alter table public.watch_titles add column if not exists starred boolean not null default false;
alter table public.watch_titles add column if not exists review text not null default '';
alter table public.watch_titles add column if not exists reviewed_at timestamptz;
alter table public.watch_titles add column if not exists finished_at timestamptz;
-- Minutes per movie or per episode; 0 when OMDb doesn't list one.
alter table public.watch_titles add column if not exists runtime_minutes integer;

create or replace function public.set_watch_dates() returns trigger language plpgsql as $$
begin
  if new.status = 'completed' then
    new.finished_at := coalesce(new.finished_at, now());
  else
    new.finished_at := null;
  end if;
  if tg_op = 'UPDATE' and new.review is distinct from old.review then
    new.reviewed_at := now();
  end if;
  return new;
end $$;

create or replace trigger watch_titles_dates
  before insert or update on public.watch_titles
  for each row execute function public.set_watch_dates();

-- Anything already marked watched is dated from when it was added.
update public.watch_titles set finished_at = added_at where status = 'completed' and finished_at is null;
