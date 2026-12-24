// Proxies OMDb (movies and TV) so the API key stays server-side.
//
// GET /omdb?resource=search&query=severance
// GET /omdb?resource=title&id=<imdb id>
// GET /omdb?resource=season&id=<imdb id>&season=<number>
//
// Requires an OMDB_API_KEY secret (free from omdbapi.com; the key only works
// after clicking the activation link they email).

const OMDB_URL = "https://www.omdbapi.com/";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

interface Item {
  imdbID: string;
  Type: string;
  Title: string;
  Year: string;
  Poster: string;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// OMDb writes "N/A" for anything it doesn't have.
const known = (value: string | undefined) => (value && value !== "N/A" ? value : "");

// "55 min" (or now and then "1 h 30 min") to minutes; 0 when OMDb doesn't say.
function minutes(runtime: string) {
  const hours = Number(/(\d+)\s*h/.exec(runtime)?.[1] ?? 0);
  return hours * 60 + Number(/(\d+)\s*min/.exec(runtime)?.[1] ?? 0);
}

async function omdb(key: string, params: Record<string, string>) {
  const url = new URL(OMDB_URL);
  url.searchParams.set("apikey", key);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  const res = await fetch(url);
  const data = await res.json().catch(() => null);
  if (!data) throw new Error(`OMDb responded ${res.status}`);
  if (data.Error === "Invalid API key!") {
    throw new Error("OMDb rejected the key. Click the activation link in OMDb's email and check the OMDB_API_KEY secret.");
  }
  if (data.Error === "Request limit reached!") throw new Error("OMDb's daily limit is used up. Try again tomorrow.");
  return data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const key = Deno.env.get("OMDB_API_KEY")?.trim();
  if (!key) return json({ error: "OMDB_API_KEY is not set on this project." }, 500);

  const params = new URL(req.url).searchParams;
  const resource = params.get("resource");
  const id = params.get("id") ?? "";
  const season = params.get("season") ?? "";

  try {
    if (resource === "search") {
      const query = params.get("query")?.trim();
      if (!query) return json({ error: "query is required" }, 400);
      const data = await omdb(key, { s: query });
      let found: Item[] = data.Search ?? [];
      let tooMany = false;
      if (data.Error === "Too many results.") {
        // Short titles like "Up" can't be searched, but can be looked up exactly.
        const exact = await omdb(key, { t: query });
        if (exact.Response === "True") found = [exact];
        else tooMany = true;
      } else if (data.Response === "False" && data.Error !== "Movie not found!") {
        throw new Error(data.Error);
      }
      const results = new Map(
        found
          .filter((r) => r.Type === "movie" || r.Type === "series")
          .map((r) => [
            r.imdbID,
            {
              imdbId: r.imdbID,
              kind: r.Type === "series" ? "tv" : "movie",
              title: r.Title,
              year: known(r.Year),
              posterUrl: known(r.Poster) || null,
            },
          ]),
      );
      return json({ results: [...results.values()], tooMany });
    }

    if (!/^tt\d+$/.test(id)) return json({ error: "id is required" }, 400);

    if (resource === "title") {
      const data = await omdb(key, { i: id, plot: "short" });
      if (data.Response === "False") throw new Error(data.Error);
      return json({
        overview: known(data.Plot),
        seasons: Number(data.totalSeasons) || 0,
        runtime: minutes(known(data.Runtime)),
      });
    }

    if (resource === "season") {
      if (!/^\d+$/.test(season)) return json({ error: "season is required" }, 400);
      const data = await omdb(key, { i: id, Season: season });
      if (data.Response === "False" && data.Error !== "Series or season not found!") throw new Error(data.Error);
      const episodes = new Map<number, { number: number; name: string }>();
      for (const e of (data.Episodes ?? []) as { Episode: string; Title: string }[]) {
        const number = Number(e.Episode);
        if (Number.isInteger(number)) episodes.set(number, { number, name: known(e.Title) });
      }
      return json({ episodes: [...episodes.values()].sort((a, b) => a.number - b.number) });
    }

    return json({ error: "unknown resource — expected 'search', 'title', or 'season'" }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "OMDb request failed" }, 502);
  }
});
