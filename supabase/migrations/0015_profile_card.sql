-- Hypercustomizable profile card: a single jsonb blob so its shape can grow
-- later without another migration each time. Banner, avatar, bio, nickname,
-- and username still come from the main profile row — this only holds the
-- purely cosmetic parts: a custom title, a status line, colors, up to four
-- freely-renamed boxes, up to three gallery images, and which of the user's
-- own series they're "repping".
alter table public.profiles
  add column card jsonb not null default '{}'::jsonb;
