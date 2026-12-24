import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth";
import {
  addWatchTitle,
  fetchSeason,
  fetchTitleInfo,
  fetchWatchedEpisodes,
  fetchWatchList,
  getWatchTitle,
  removeWatchTitle,
  searchTitles,
  setEpisodesWatched,
  updateWatchTitle,
  WATCH_STATUS_LABELS,
  type SearchResult,
  type WatchKind,
  type WatchRow,
  type WatchStatus,
  type WatchTitle,
} from "../lib/watch";
import { Icon } from "./Icons";
import Modal from "./Modal";
import RatingStars from "./RatingStars";

const FILTERS: Array<[WatchKind | "all", string]> = [
  ["all", "all"],
  ["movie", "Movies"],
  ["tv", "Shows"],
];

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

function Credit() {
  return (
    <div className="sub" style={{ textAlign: "center", fontSize: 10, opacity: 0.6, marginTop: 18 }}>
      Movie and TV data from OMDb (CC BY-NC 4.0)
    </div>
  );
}

function Poster({ url, title, style }: { url: string | null; title: string; style?: React.CSSProperties }) {
  // Some of OMDb's poster links are dead.
  const [broken, setBroken] = useState(false);
  return url && !broken ? (
    <img className="cover" src={url} alt="" loading="lazy" style={style} onError={() => setBroken(true)} />
  ) : (
    <div className="cover" style={style}>
      {title.slice(0, 2).toUpperCase()}
    </div>
  );
}

export default function Watch({ titleId, onOpen }: { titleId?: string; onOpen: (titleId?: string) => void }) {
  return titleId ? <TitleDetail titleId={titleId} onBack={() => onOpen()} /> : <WatchList onOpen={onOpen} />;
}

function WatchList({ onOpen }: { onOpen: (titleId: string) => void }) {
  const { profile } = useAuth();
  const [rows, setRows] = useState<WatchRow[] | null>(null);
  const [filter, setFilter] = useState<WatchKind | "all">("all");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!profile) return;
    fetchWatchList(profile.id).then(setRows, (e) => setError(message(e)));
  }, [profile]);

  const visible = rows?.filter((r) => filter === "all" || r.kind === filter) ?? [];

  return (
    <div>
      <div className="page-title">Your TV</div>

      <div className="tabs-inline">
        {FILTERS.map(([value, label]) => (
          <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>
            {label}
          </button>
        ))}
      </div>

      {error && <div className="auth-error">{error}</div>}
      {rows === null && !error && <div className="empty">Loading…</div>}
      {rows !== null && visible.length === 0 && (
        <div className="empty">
          Nothing here yet.
          <br />
          Tap + to add a movie or show.
        </div>
      )}

      <div className="cover-grid">
        {visible.map((row) => (
          <div className="cover-tile" key={row.id} onClick={() => onOpen(row.id)}>
            <Poster url={row.poster_url} title={row.title} />
            <h3>{row.title}</h3>
            <div className="tile-meta">
              {row.kind === "tv" && (
                <span>
                  {row.watchedCount}/{row.episode_count || "–"}
                </span>
              )}
              <span>{WATCH_STATUS_LABELS[row.status]}</span>
            </div>
            {row.kind === "tv" && !!row.episode_count && (
              <div className="progress-bar">
                <div style={{ width: `${Math.min(100, Math.round((row.watchedCount / row.episode_count) * 100))}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>

      <Credit />

      <button className="fab" onClick={() => setAdding(true)} aria-label="Add a movie or show">
        <Icon name="plus" />
      </button>

      {adding && <AddModal rows={rows ?? []} onClose={() => setAdding(false)} onOpen={onOpen} />}
    </div>
  );
}

function AddModal({
  rows,
  onClose,
  onOpen,
}: {
  rows: WatchRow[];
  onClose: () => void;
  onOpen: (titleId: string) => void;
}) {
  const { profile } = useAuth();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [tooMany, setTooMany] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let stale = false;
    setError("");
    if (query.trim().length < 2) {
      setResults(null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const found = await searchTitles(query.trim());
        if (stale) return;
        setResults(found.results);
        setTooMany(found.tooMany);
      } catch (e) {
        if (!stale) setError(message(e));
      }
    }, 600); // OMDb allows 1,000 requests a day, so wait for a pause in typing.
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [query]);

  async function pick(result: SearchResult) {
    if (!profile || busy) return;
    const existing = rows.find((r) => r.kind === result.kind && r.imdb_id === result.imdbId);
    if (existing) return onOpen(existing.id);
    setBusy(true);
    try {
      onOpen((await addWatchTitle(profile.id, result)).id);
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  }

  return (
    <Modal title="Add a movie or show" onClose={onClose}>
      <label className="field">
        <span>Search</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Severance, Spider-Man…" autoFocus />
      </label>
      {error && <div className="auth-error">{error}</div>}
      <div>
        {results?.map((r) => (
          <div className="card series-row" key={r.imdbId} onClick={() => pick(r)}>
            <Poster url={r.posterUrl} title={r.title} />
            <div className="meta">
              <h3>{r.title}</h3>
              <div className="sub">
                {r.kind === "tv" ? "Show" : "Movie"}
                {r.year ? ` · ${r.year}` : ""}
              </div>
            </div>
          </div>
        ))}
        {results?.length === 0 && (
          <div className="empty">{tooMany ? "Type more of the title." : "No matches. Try the full title."}</div>
        )}
      </div>
      <Credit />
    </Modal>
  );
}

function TitleDetail({ titleId, onBack }: { titleId: string; onBack: () => void }) {
  const [title, setTitle] = useState<WatchTitle | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getWatchTitle(titleId).then(setTitle, (e) => setError(message(e)));
  }, [titleId]);

  async function save(patch: Partial<Pick<WatchTitle, "status" | "rating" | "episode_count" | "season_episodes">>) {
    setTitle((t) => (t ? { ...t, ...patch } : t));
    try {
      await updateWatchTitle(titleId, patch);
    } catch (e) {
      setError(message(e));
    }
  }

  async function remove() {
    if (!window.confirm(`Remove ${title?.title} from your list?`)) return;
    try {
      await removeWatchTitle(titleId);
      onBack();
    } catch (e) {
      setError(message(e));
    }
  }

  // A movie can't be part-way through, so it has no "Watching".
  const statuses = (Object.keys(WATCH_STATUS_LABELS) as WatchStatus[]).filter(
    (s) => title?.kind === "tv" || s !== "watching",
  );

  return (
    <div>
      <div className="detail-header">
        <button className="back" onClick={onBack} aria-label="Back">
          <Icon name="back" />
        </button>
        <div className="page-title" style={{ margin: 0 }}>{title?.title}</div>
      </div>

      {error && <div className="auth-error">{error}</div>}
      {!title && !error && <div className="empty">Loading…</div>}

      {title && (
        <>
          <div className="card">
            <div style={{ display: "flex", gap: 14 }}>
              <Poster url={title.poster_url} title={title.title} style={{ width: 72, height: 108 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="sub">
                  {title.kind === "tv" ? "Show" : "Movie"}
                  {title.year ? ` · ${title.year}` : ""}
                </div>
                {title.overview && (
                  <p style={{ fontSize: 13, color: "var(--text-dim)", margin: "6px 0 0" }}>{title.overview}</p>
                )}
              </div>
            </div>

            <div className="tabs-inline" style={{ marginTop: 14, marginBottom: 0 }}>
              {statuses.map((s) => (
                <button key={s} className={title.status === s ? "active" : ""} onClick={() => save({ status: s })}>
                  {WATCH_STATUS_LABELS[s]}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              <RatingStars value={title.rating ?? 0} onChange={(rating) => save({ rating })} />
              <button className="btn-danger" onClick={remove}>Remove</button>
            </div>
          </div>

          {title.kind === "tv" && <Episodes title={title} onCount={save} />}
        </>
      )}
      <Credit />
    </div>
  );
}

function Episodes({
  title,
  onCount,
}: {
  title: WatchTitle;
  onCount: (patch: Pick<WatchTitle, "episode_count" | "season_episodes">) => void;
}) {
  const [seasons, setSeasons] = useState<number[]>([]);
  const [season, setSeason] = useState<number | null>(null);
  const [episodes, setEpisodes] = useState<{ number: number; name: string }[] | null>(null);
  const [watched, setWatched] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const loaded = useRef(new Map<number, ReturnType<typeof fetchSeason>>());

  // Each season is requested once per visit, to go easy on OMDb's daily limit.
  function loadSeason(n: number) {
    let list = loaded.current.get(n);
    if (!list) {
      list = fetchSeason(title.imdb_id, n);
      loaded.current.set(n, list);
      list.catch(() => loaded.current.delete(n));
    }
    return list;
  }

  useEffect(() => {
    async function load() {
      const [info, seen] = await Promise.all([fetchTitleInfo(title.imdb_id), fetchWatchedEpisodes(title.id)]);
      const numbers = Array.from({ length: info.seasons }, (_, i) => i + 1);
      setWatched(seen);
      setSeasons(numbers);
      setSeason(numbers[0] ?? null);
      if (numbers.length === 0) return setEpisodes([]);

      // Only unseen seasons are counted, plus the latest, where new episodes appear.
      const counts = { ...title.season_episodes };
      const stale = numbers.filter((n) => counts[n] === undefined || n === info.seasons);
      const lists = await Promise.all(stale.map(loadSeason));
      stale.forEach((n, i) => (counts[n] = lists[i].length));
      const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
      if (total !== title.episode_count) onCount({ episode_count: total, season_episodes: counts });
    }
    load().catch((e) => setError(message(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title.id]);

  useEffect(() => {
    if (season === null) return;
    let stale = false;
    setEpisodes(null);
    loadSeason(season).then(
      (list) => !stale && setEpisodes(list),
      (e) => !stale && setError(message(e)),
    );
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season, title.id]);

  async function mark(numbers: number[], value: boolean) {
    if (season === null) return;
    const before = watched;
    const next = new Set(watched);
    for (const n of numbers) value ? next.add(`${season}:${n}`) : next.delete(`${season}:${n}`);
    setWatched(next);
    try {
      await setEpisodesWatched(title.id, season, numbers, value);
    } catch (e) {
      setWatched(before);
      setError(message(e));
    }
  }

  const allWatched = !!episodes?.length && episodes.every((e) => watched.has(`${season}:${e.number}`));

  return (
    <>
      <div className="section-title">
        episodes {!!title.episode_count && `· ${watched.size}/${title.episode_count} watched`}
      </div>

      {error && <div className="auth-error">{error}</div>}

      <div className="tabs-inline" style={{ marginBottom: 12 }}>
        {seasons.map((n) => (
          <button key={n} className={season === n ? "active" : ""} onClick={() => setSeason(n)}>
            Season {n}
          </button>
        ))}
      </div>

      {!!episodes?.length && (
        <div style={{ textAlign: "center", marginBottom: 12 }}>
          <button className="btn-secondary" onClick={() => mark(episodes.map((e) => e.number), !allWatched)}>
            {allWatched ? "Unmark season" : "Mark season watched"}
          </button>
        </div>
      )}

      <div className="card">
        {episodes === null && !error && <div className="empty">Loading…</div>}
        {episodes?.length === 0 && <div className="empty">No episodes listed yet.</div>}
        {episodes?.map((e) => {
          const seen = watched.has(`${season}:${e.number}`);
          return (
            <div className="issue-row" key={e.number}>
              <span className="num">{e.number}</span>
              <span className="title">{e.name || `Episode ${e.number}`}</span>
              <button className={`read-toggle ${seen ? "read" : ""}`} onClick={() => mark([e.number], !seen)} aria-label="Toggle watched">
                <Icon name="check" size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
