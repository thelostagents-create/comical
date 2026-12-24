// TV shows come from TVmaze (movies still come from OMDb). It needs no key and
// accepts requests straight from the browser. Its data is CC BY-SA.
const BASE = "https://api.tvmaze.com";

interface ApiShow {
  id: number;
  name: string;
  premiered: string | null;
  image: { medium: string } | null;
  summary: string | null;
  runtime: number | null;
  averageRuntime: number | null;
  externals: { imdb: string | null };
}

interface ApiEpisode {
  season: number;
  number: number | null;
  name: string | null;
  runtime: number | null;
  airdate: string | null;
}

// null when TVmaze has nothing at that address.
async function get<T>(path: string): Promise<T | null> {
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(BASE + path);
    } catch {
      throw new Error("Couldn't reach TVmaze. Check your connection and try again.");
    }
    if (res.ok) return res.json();
    if (res.status === 404) return null;
    // It allows 20 requests every 10 seconds, so a busy moment is worth waiting out.
    if (res.status !== 429 || attempt === 3) throw new Error(`TVmaze responded ${res.status}.`);
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}

// Shows are saved by IMDb id, like movies, or by TVmaze's own when there's none.
const keyOf = (show: ApiShow) => show.externals.imdb ?? `tvmaze:${show.id}`;

const textOf = (html: string | null) =>
  html ? (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").trim() : "";

const search = (query: string) => get<{ show: ApiShow }[]>(`/search/shows?q=${encodeURIComponent(query)}`);

export async function searchShows(query: string) {
  return ((await search(query)) ?? []).map(({ show }) => ({
    imdbId: keyOf(show),
    tvmazeId: show.id,
    kind: "tv" as const,
    title: show.name,
    year: show.premiered?.slice(0, 4) ?? "",
    posterUrl: show.image?.medium ?? null,
  }));
}

// A saved show: its TVmaze id if already known, otherwise found by IMDb id.
async function findId(key: string, name: string, knownId?: number): Promise<number | null> {
  if (knownId) return knownId;
  if (key.startsWith("tvmaze:")) return Number(key.slice(7));
  // The lookup redirects to the show; searching by name covers it if that fails.
  const found = await get<ApiShow>(`/lookup/shows?imdb=${key}`).catch(() => null);
  if (found) return found.id;
  return (await search(name))?.find(({ show }) => show.externals.imdb === key)?.show.id ?? null;
}

export interface Episode {
  season: number;
  number: number;
  name: string;
}

export async function fetchShow(key: string, name: string, knownId?: number) {
  const id = await findId(key, name, knownId);
  const show = id ? await get<ApiShow & { _embedded: { episodes: ApiEpisode[] } }>(`/shows/${id}?embed=episodes`) : null;
  if (!show) throw new Error(`TVmaze doesn't have ${name}.`);

  // Only episodes that have aired, so upcoming ones don't count towards anything.
  const today = new Date().toISOString().slice(0, 10);
  const aired = show._embedded.episodes.filter((e) => e.number !== null && e.airdate && e.airdate <= today);
  const fallback = show.averageRuntime ?? show.runtime ?? 0;
  const lengths = aired.map((e) => e.runtime ?? fallback).filter((minutes) => minutes > 0);

  return {
    id: show.id,
    overview: textOf(show.summary),
    posterUrl: show.image?.medium ?? null,
    episodes: aired.map((e): Episode => ({ season: e.season, number: e.number!, name: e.name ?? "" })),
    // The average over this show's episodes; 0 when none are listed.
    runtime: lengths.length ? Math.round(lengths.reduce((sum, m) => sum + m, 0) / lengths.length) : fallback,
  };
}

export type Show = Awaited<ReturnType<typeof fetchShow>>;
