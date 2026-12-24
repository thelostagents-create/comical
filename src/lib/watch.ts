// The TV tab's data: movies and shows from OMDb, saved per user.
import { supabase } from "./supabase";

export type WatchKind = "movie" | "tv";
export type WatchStatus = "plan_to_watch" | "watching" | "completed" | "dropped";

export const WATCH_STATUS_LABELS: Record<WatchStatus, string> = {
  plan_to_watch: "Plan to Watch",
  watching: "Watching",
  completed: "Watched",
  dropped: "Dropped",
};

export interface SearchResult {
  imdbId: string;
  kind: WatchKind;
  title: string;
  year: string;
  posterUrl: string | null;
}

export interface WatchTitle {
  id: string;
  user_id: string;
  imdb_id: string;
  kind: WatchKind;
  title: string;
  poster_url: string | null;
  year: string | null;
  overview: string;
  episode_count: number | null;
  season_episodes: Record<string, number> | null;
  status: WatchStatus;
  rating: number | null;
  added_at: string;
  // Absent until 0017_tv_journal.sql has been run.
  review?: string;
  starred?: boolean;
  times_watched?: number;
  runtime_minutes?: number | null;
  reviewed_at?: string | null;
  finished_at?: string | null;
}

export type WatchRow = WatchTitle & { watchedCount: number };

// Minutes for one movie or episode. For a miniseries OMDb often lists the whole
// series (WandaVision: 350), so a show "episode" over two hours is that total.
export function episodeMinutes(title: WatchTitle) {
  const listed = title.runtime_minutes ?? 0;
  return title.kind === "tv" && listed > 120 && title.episode_count ? listed / title.episode_count : listed;
}

// Starts at 0 and becomes 1 on finishing: marked Watched, or every episode of
// a show ticked.
export function timesWatched(title: WatchTitle, watchedCount: number) {
  const finished = title.status === "completed" || (!!title.episode_count && watchedCount >= title.episode_count);
  return Math.max(title.times_watched ?? 0, finished ? 1 : 0);
}

// How many movies or episodes to count: for a show, the ticked episodes, or
// every episode for each time through, whichever is more.
export function plays(title: WatchRow) {
  const times = timesWatched(title, title.watchedCount);
  return title.kind === "tv" ? Math.max(title.watchedCount, times * (title.episode_count ?? 0)) : times;
}

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

// The tab ships before the SQL is run, so say what's missing instead of failing blankly.
function fail(error: { code?: string; message: string }): never {
  // Missing table, or missing column from an older version of the SQL.
  if (error.code === "PGRST204" && error.message.includes("times_watched")) {
    throw new Error("Times watched isn't set up yet: run 0018_times_watched.sql in Supabase.");
  }
  if (error.code === "PGRST204" && /review|starred|runtime/.test(error.message)) {
    throw new Error("Blurbs and stars aren't set up yet: run 0017_tv_journal.sql in Supabase.");
  }
  if (["42P01", "PGRST204", "PGRST205"].includes(error.code ?? "")) {
    throw new Error("TV isn't set up yet: run 0016_watch.sql in Supabase.");
  }
  throw new Error(error.message);
}

async function omdb<T>(query: string): Promise<T> {
  const { data, error } = await db().functions.invoke(`omdb?${query}`, { method: "GET" });
  if (!error) return data as T;
  // With no reply at all (usually a function that isn't deployed under this
  // name), the context is the network error instead of a Response.
  const { context } = error as { context?: unknown };
  const response = context instanceof Response ? context : null;
  if (!response || response.status === 404) {
    throw new Error("Couldn't reach the omdb function. In Supabase, check it's deployed and its URL ends in /omdb.");
  }
  const body = await response.json().catch(() => null);
  throw new Error(body?.error ?? `The omdb function failed (${response.status}). Check its logs in Supabase.`);
}

export async function searchTitles(query: string) {
  return omdb<{ results: SearchResult[]; tooMany: boolean }>(`resource=search&query=${encodeURIComponent(query)}`);
}

export async function fetchTitleInfo(imdbId: string) {
  // `runtime` is missing until the omdb function has been updated.
  return omdb<{ overview: string; seasons: number; runtime?: number }>(`resource=title&id=${imdbId}`);
}

export async function fetchSeason(imdbId: string, season: number) {
  return (await omdb<{ episodes: { number: number; name: string }[] }>(`resource=season&id=${imdbId}&season=${season}`))
    .episodes;
}

export async function fetchWatchList(userId: string): Promise<WatchRow[]> {
  const { data, error } = await db()
    .from("watch_titles")
    .select("*, watched_episodes(count)")
    .eq("user_id", userId)
    .order("added_at", { ascending: false });
  if (error) fail(error);
  return ((data ?? []) as (WatchTitle & { watched_episodes: { count: number }[] })[]).map((row) => ({
    ...row,
    watchedCount: row.watched_episodes[0]?.count ?? 0,
  }));
}

export async function getWatchTitle(id: string): Promise<WatchTitle> {
  const { data, error } = await db().from("watch_titles").select("*").eq("id", id).single();
  if (error) fail(error);
  return data as WatchTitle;
}

export async function addWatchTitle(userId: string, result: SearchResult): Promise<WatchTitle> {
  // Search results have no description, so it comes from the title itself.
  const { overview, runtime } = await fetchTitleInfo(result.imdbId);
  const { data, error } = await db()
    .from("watch_titles")
    .insert({
      user_id: userId,
      imdb_id: result.imdbId,
      kind: result.kind,
      title: result.title,
      poster_url: result.posterUrl,
      year: result.year,
      overview,
    })
    .select()
    .single();
  if (error) fail(error);
  // Saved separately so adding still works before 0017_tv_journal.sql is run.
  if (runtime !== undefined) await updateWatchTitle(data.id, { runtime_minutes: runtime }).catch(() => {});
  return data as WatchTitle;
}

export async function updateWatchTitle(
  id: string,
  patch: Partial<Pick<WatchTitle, "status" | "rating" | "review" | "starred" | "times_watched" | "runtime_minutes" | "episode_count" | "season_episodes">>,
) {
  const { error } = await db().from("watch_titles").update(patch).eq("id", id);
  if (error) fail(error);
}

export async function removeWatchTitle(id: string) {
  const { error } = await db().from("watch_titles").delete().eq("id", id);
  if (error) fail(error);
}

// Returns "season:episode" keys. Paged, since long shows pass Supabase's 1000-row limit.
export async function fetchWatchedEpisodes(titleId: string): Promise<Set<string>> {
  const watched = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db()
      .from("watched_episodes")
      .select("season, episode")
      .eq("title_id", titleId)
      .order("season")
      .order("episode")
      .range(from, from + 999);
    if (error) fail(error);
    for (const row of data ?? []) watched.add(`${row.season}:${row.episode}`);
    if ((data ?? []).length < 1000) return watched;
  }
}

export async function setEpisodesWatched(titleId: string, season: number, episodes: number[], watched: boolean) {
  const table = db().from("watched_episodes");
  const { error } = watched
    ? await table.upsert(
        episodes.map((episode) => ({ title_id: titleId, season, episode })),
        { onConflict: "title_id,season,episode", ignoreDuplicates: true },
      )
    : await table.delete().eq("title_id", titleId).eq("season", season).in("episode", episodes);
  if (error) fail(error);
}

export interface EpisodeRead {
  title_id: string;
  season: number;
  episode: number;
  watched_at: string;
}

// Newest first. Filtered by owner, since other people's shared lists are readable too.
export async function fetchEpisodeHistory(userId: string, limit: number, offset: number): Promise<EpisodeRead[]> {
  const { data, error } = await db()
    .from("watched_episodes")
    .select("title_id, season, episode, watched_at, watch_titles!inner(user_id)")
    .eq("watch_titles.user_id", userId)
    .order("watched_at", { ascending: false })
    .order("title_id")
    .order("season")
    .order("episode")
    .range(offset, offset + limit - 1);
  if (error) fail(error);
  return (data ?? []) as EpisodeRead[];
}
