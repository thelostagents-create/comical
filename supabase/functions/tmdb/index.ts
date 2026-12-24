// Proxies TMDB (movies and TV) so the API key stays server-side.
//
// GET /tmdb?resource=search&query=severance
// GET /tmdb?resource=show&id=<tmdb id>
// GET /tmdb?resource=season&id=<tmdb id>&season=<number>
//
// Requires a TMDB_API_KEY secret: either the "API Key" or the "API Read
// Access Token" from your TMDB account settings works.

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p/w342";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

interface Result {
  id: number;
  media_type: string;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  overview?: string;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function tmdb(path: string, key: string, params: Record<string, string> = {}) {
  const url = new URL(TMDB_BASE + path);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  // The read access token is a long JWT sent as a header; the short key is a query param.
  const isToken = key.startsWith("eyJ");
  if (!isToken) url.searchParams.set("api_key", key);
  const res = await fetch(url, isToken ? { headers: { Authorization: `Bearer ${key}` } } : {});
  if (res.status === 401) throw new Error("TMDB rejected the key — check the TMDB_API_KEY secret.");
  if (!res.ok) throw new Error(`TMDB responded ${res.status}`);
  return res.json();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const key = Deno.env.get("TMDB_API_KEY")?.trim();
  if (!key) return json({ error: "TMDB_API_KEY is not set on this project." }, 500);

  const params = new URL(req.url).searchParams;
  const resource = params.get("resource");
  const id = params.get("id") ?? "";
  const season = params.get("season") ?? "";

  try {
    if (resource === "search") {
      const query = params.get("query")?.trim();
      if (!query) return json({ error: "query is required" }, 400);
      const data = await tmdb("/search/multi", key, { query });
      const results = ((data.results ?? []) as Result[])
        .filter((r) => r.media_type === "movie" || r.media_type === "tv")
        .map((r) => ({
          tmdbId: r.id,
          kind: r.media_type,
          title: r.title ?? r.name ?? "",
          year: (r.release_date || r.first_air_date || "").slice(0, 4),
          posterUrl: r.poster_path ? IMAGE_BASE + r.poster_path : null,
          overview: r.overview ?? "",
        }));
      return json({ results });
    }

    // Digits only, since these go into the TMDB path.
    if (!/^\d+$/.test(id)) return json({ error: "id is required" }, 400);

    if (resource === "show") {
      const data = await tmdb(`/tv/${id}`, key);
      // Season 0 is TMDB's "specials" bucket, left out of episode tracking.
      const seasons = ((data.seasons ?? []) as { season_number: number; episode_count: number }[])
        .filter((s) => s.season_number > 0 && s.episode_count > 0)
        .map((s) => ({ number: s.season_number, episodeCount: s.episode_count }));
      return json({ seasons, episodeCount: seasons.reduce((n, s) => n + s.episodeCount, 0) });
    }

    if (resource === "season") {
      if (!/^\d+$/.test(season)) return json({ error: "season is required" }, 400);
      const data = await tmdb(`/tv/${id}/season/${season}`, key);
      const episodes = ((data.episodes ?? []) as { episode_number: number; name?: string }[]).map((e) => ({
        number: e.episode_number,
        name: e.name ?? "",
      }));
      return json({ episodes });
    }

    return json({ error: "unknown resource — expected 'search', 'show', or 'season'" }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "TMDB request failed" }, 502);
  }
});
