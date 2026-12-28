import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import {
  addWatchTitle,
  fetchWatchedEpisodes,
  fetchWatchList,
  getWatchTitle,
  listStatus,
  removeWatchTitle,
  saveWatchBlurb,
  searchMovies,
  setEpisodesWatched,
  showPatch,
  timesWatched,
  tvmazeId,
  updateWatchTitle,
  WATCH_STATUS_LABELS,
  type SearchResult,
  type WatchKind,
  type WatchRow,
  type WatchStatus,
  type WatchTitle,
} from "../lib/watch";
import { updateProfile } from "../lib/data";
import BlurbAudience from "./BlurbAudience";
import { journalCover } from "../lib/journalPrefs";
import { withCardDefaults } from "../lib/profileCard";
import { fetchShow, searchShows, type Episode } from "../lib/tvmaze";
import { Icon } from "./Icons";
import Modal from "./Modal";
import RatingStars from "./RatingStars";
import StarFilter from "./StarFilter";
import Reviews from "./Reviews";
import TvJournal from "./TvJournal";
import WatchCover from "./WatchCover";
import WatchPoster from "./WatchPoster";

const FILTERS: Array<[WatchKind | "all", string]> = [
  ["all", "all"],
  ["movie", "Movies"],
  ["tv", "Shows"],
];

const STATUS_FILTERS: Array<[WatchStatus | "all", string]> = [
  ["all", "any status"],
  ["watching", "Watching"],
  ["completed", "Watched"],
];

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

export function Credit() {
  return (
    <div className="sub" style={{ textAlign: "center", fontSize: 10, opacity: 0.6, marginTop: 18 }}>
      Shows from TVmaze (CC BY-SA). Movies from OMDb (CC BY-NC 4.0).
    </div>
  );
}

export interface WatchView {
  titleId?: string;
  journal?: boolean;
}

export default function Watch({ titleId, journal, onGo }: WatchView & { onGo: (view: WatchView) => void }) {
  // "Back" from a title returns to wherever it was opened from.
  if (titleId) return <TitleDetail titleId={titleId} onBack={() => onGo({ journal })} />;
  if (journal) return <TvJournal onBack={() => onGo({})} onOpen={(id) => onGo({ titleId: id, journal: true })} />;
  return <WatchList onOpen={(id) => onGo({ titleId: id })} onOpenJournal={() => onGo({ journal: true })} />;
}

function WatchList({
  onOpen,
  onOpenJournal,
}: {
  onOpen: (titleId: string) => void;
  onOpenJournal: () => void;
}) {
  const { profile } = useAuth();
  const [rows, setRows] = useState<WatchRow[] | null>(null);
  const [filter, setFilter] = useState<WatchKind | "all">("all");
  const [stars, setStars] = useState(0);
  const [status, setStatus] = useState<WatchStatus | "all">("all");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!profile) return;
    fetchWatchList(profile.id).then(setRows, (e) => setError(message(e)));
  }, [profile]);

  // Starred first, like the comic library; otherwise newest first.
  const visible = (
    rows?.filter(
      (r) =>
        (filter === "all" || r.kind === filter) &&
        (status === "all" || listStatus(r) === status) &&
        (!stars || r.rating === stars),
    ) ?? []
  ).sort((a, b) => Number(!!b.starred) - Number(!!a.starred));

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

      <div className="tabs-inline" role="group" aria-label="Filter by status">
        {STATUS_FILTERS.map(([value, label]) => (
          <button key={value} className={status === value ? "active" : ""} aria-pressed={status === value} onClick={() => setStatus(value)}>
            {label}
          </button>
        ))}
      </div>

      <StarFilter value={stars} onChange={setStars} />

      {error && <div className="auth-error">{error}</div>}
      {rows === null && !error && <div className="empty">Loading…</div>}
      {rows !== null && visible.length === 0 && (
        <div className="empty">
          {stars || status !== "all" ? (
            "Nothing matches these filters."
          ) : (
            <>
              Nothing here yet.
              <br />
              Tap + to add a movie or show.
            </>
          )}
        </div>
      )}

      <div className="cover-grid">
        <div className="cover-tile journal-tile" onClick={onOpenJournal}>
          {journalCover(profile, "tv", true) ? (
            <img className="cover" src={journalCover(profile, "tv", true)!} alt="" />
          ) : (
            <div className="cover">
              <Icon name="sparkle" size={18} />
            </div>
          )}
          <h3>TV Journal</h3>
          <div className="tile-meta">
            <span>your stats</span>
          </div>
        </div>
        {visible.map((row) => (
          <div className="cover-tile" key={row.id} onClick={() => onOpen(row.id)}>
            <WatchCover row={row} />
            <h3>{row.title}</h3>
            <div className="tile-meta">
              {row.kind === "tv" && (
                <span>
                  {row.watchedCount}/{row.episode_count || "–"}
                </span>
              )}
              <span>{WATCH_STATUS_LABELS[listStatus(row)]}</span>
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
      // One failing source shouldn't hide the other's results.
      const [shows, movies] = await Promise.allSettled([searchShows(query.trim()), searchMovies(query.trim())]);
      if (stale) return;
      const a = shows.status === "fulfilled" ? shows.value : [];
      const b = movies.status === "fulfilled" ? movies.value.results : [];
      // Alternated, so neither kind gets buried under the other.
      const mixed = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat();
      setResults(mixed.filter(Boolean) as SearchResult[]);
      setTooMany(movies.status === "fulfilled" && movies.value.tooMany);
      const failed = [shows, movies].find((r) => r.status === "rejected");
      if (failed) setError(message((failed as PromiseRejectedResult).reason));
    }, 600); // OMDb allows 1,000 requests a day, so wait for a pause in typing.
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [query]);

  async function pick(result: SearchResult) {
    if (!profile || busy) return;
    const existing = rows.find(
      (r) => r.kind === result.kind && (r.imdb_id === result.imdbId || (!!result.tvmazeId && tvmazeId(r) === result.tvmazeId)),
    );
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
          <div className="card series-row" key={`${r.kind}-${r.imdbId}-${r.tvmazeId ?? ""}`} onClick={() => pick(r)}>
            <WatchPoster url={r.posterUrl} title={r.title} />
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
  const { profile, refreshProfile } = useAuth();
  const [title, setTitle] = useState<WatchTitle | null>(null);
  const [error, setError] = useState("");
  // Bumped after saving, so the average and reviews load again.
  const [saved, setSaved] = useState(0);
  // Ticked episodes, reported by the list below.
  const [seen, setSeen] = useState(0);

  useEffect(() => {
    getWatchTitle(titleId).then(setTitle, (e) => setError(message(e)));
  }, [titleId]);

  async function save(patch: Partial<Pick<WatchTitle, "status" | "rating" | "episode_count" | "season_episodes" | "times_watched" | "runtime_minutes" | "poster_url">>) {
    setTitle((t) => (t ? { ...t, ...patch } : t));
    try {
      await updateWatchTitle(titleId, patch);
      setSaved((n) => n + 1);
    } catch (e) {
      setError(message(e));
    }
  }

  async function toggleStar() {
    if (!title) return;
    const starred = !title.starred;
    setError("");
    setTitle({ ...title, starred });
    try {
      await updateWatchTitle(titleId, { starred });
    } catch (e) {
      setTitle((t) => (t ? { ...t, starred: !starred } : t));
      setError(message(e));
    }
  }

  async function setTimesWatched(times: number) {
    if (!title) return;
    const before = title.times_watched ?? 0;
    setError("");
    setTitle({ ...title, times_watched: times });
    try {
      await updateWatchTitle(titleId, { times_watched: times });
    } catch (e) {
      setTitle((t) => (t ? { ...t, times_watched: before } : t));
      setError(message(e));
    }
  }

  async function remove() {
    if (!window.confirm(`Remove ${title?.title} from your list?`)) return;
    try {
      await removeWatchTitle(titleId);
      // It can't stay a favorite once it's off your list.
      const picks = profile?.card?.favoriteTv;
      if (profile && picks?.some((p) => p.id === titleId)) {
        const card = { ...withCardDefaults(profile.card), favoriteTv: picks.filter((p) => p.id !== titleId) };
        await updateProfile(profile.id, { card });
        await refreshProfile();
      }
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
              <WatchPoster url={title.poster_url} title={title.title} style={{ width: 72, height: 108 }} />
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

            <Reviews target={{ kind: title.kind, imdbId: title.imdb_id }} name={title.title} version={saved} />

            <div className="tabs-inline" style={{ marginTop: 14, marginBottom: 0 }}>
              {statuses.map((s) => (
                <button key={s} className={title.status === s ? "active" : ""} onClick={() => save({ status: s })}>
                  {WATCH_STATUS_LABELS[s]}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              <RatingStars value={title.rating ?? 0} onChange={(rating) => save({ rating })} />
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  className={`star-toggle ${title.starred ? "starred" : ""}`}
                  onClick={toggleStar}
                  aria-label={title.starred ? "Unstar" : "Star"}
                  title={title.starred ? "Starred — shows first in your TV list" : "Star to show first in your TV list"}
                >
                  <Icon name="star" size={16} />
                </button>
                <button className="btn-danger" onClick={remove}>Remove</button>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
              <span style={{ fontSize: 13 }}>Times watched</span>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  className="icon-btn"
                  // Can't go below the 1 that finishing it gave.
                  disabled={timesWatched(title, seen) <= timesWatched({ ...title, times_watched: 0 }, seen)}
                  onClick={() => setTimesWatched(timesWatched(title, seen) - 1)}
                  aria-label="Watched one time fewer"
                >
                  −
                </button>
                <b style={{ minWidth: 20, textAlign: "center" }}>{timesWatched(title, seen)}</b>
                <button className="icon-btn" onClick={() => setTimesWatched(timesWatched(title, seen) + 1)} aria-label="Watched one more time">
                  +
                </button>
              </div>
            </div>

            <Blurb
              note={
                profile?.tv_journal_public
                  ? "Public: others can see this in your TV journal and under See reviews."
                  : "Your TV journal is private, so only you can see this."
              }
              saved={title.review ?? ""}
              savedHidden={title.review_private ?? false}
              onSave={async (review, hidden) => {
                setError("");
                try {
                  await saveWatchBlurb(titleId, title.user_id, review, hidden);
                  setSaved((n) => n + 1);
                  setTitle((t) => (t ? { ...t, review, review_private: hidden && review !== "" } : t));
                } catch (e) {
                  setError(message(e));
                }
              }}
            />
          </div>

          {title.kind === "tv" && <Episodes title={title} onCount={save} onSeen={setSeen} />}
          {title.kind === "movie" && <MovieRow title={title} onChange={save} />}
        </>
      )}
      <Credit />
    </div>
  );
}

function Blurb({
  saved,
  savedHidden,
  note,
  onSave,
}: {
  saved: string;
  savedHidden: boolean;
  note: string;
  onSave: (review: string, hidden: boolean) => Promise<void>;
}) {
  const [text, setText] = useState(saved);
  const [hidden, setHidden] = useState(savedHidden);
  const [busy, setBusy] = useState(false);
  const changed = text.trim() !== saved || (hidden !== savedHidden && text.trim() !== "");

  return (
    <div style={{ marginTop: 12 }}>
      <label className="field">
        <span>Your blurb</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="What did you think?" />
      </label>
      <BlurbAudience hidden={hidden} onChange={setHidden} note={note} />
      {(changed || busy) && (
        <button
          className="btn-primary"
          style={{ width: "100%", marginTop: 8 }}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onSave(text.trim(), hidden);
            setBusy(false);
          }}
        >
          {busy ? "Saving…" : "Save blurb"}
        </button>
      )}
    </div>
  );
}

// A movie ticks off like a one-episode show. It's the same as marking it Watched.
function MovieRow({
  title,
  onChange,
}: {
  title: WatchTitle;
  onChange: (patch: Partial<Pick<WatchTitle, "status" | "times_watched">>) => void;
}) {
  const times = timesWatched(title, 0);
  const watched = times > 0;

  function toggle() {
    if (!watched) return onChange({ status: "completed" });
    if (times > 1 && !window.confirm(`Clear that you watched this ${times} times?`)) return;
    // The count column is missing until 0018_times_watched.sql has been run.
    onChange({ status: "plan_to_watch", ...(title.times_watched !== undefined && { times_watched: 0 }) });
  }

  return (
    <>
      <div className="section-title">movie · {watched ? 1 : 0}/1 watched</div>
      <div className="card">
        <div className="issue-row">
          <span className="num">1</span>
          <span className="title">{title.title}</span>
          <button className={`read-toggle ${watched ? "read" : ""}`} onClick={toggle} aria-label="Toggle watched">
            <Icon name="check" size={16} />
          </button>
        </div>
      </div>
    </>
  );
}

function Episodes({
  title,
  onCount,
  onSeen,
}: {
  title: WatchTitle;
  onSeen: (count: number) => void;
  onCount: (patch: ReturnType<typeof showPatch>) => void;
}) {
  const [all, setAll] = useState<Episode[] | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [watched, setWatched] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");

  useEffect(() => onSeen(watched.size), [watched, onSeen]);

  useEffect(() => {
    async function load() {
      const [show, seen] = await Promise.all([
        fetchShow(title.imdb_id, title.title, tvmazeId(title)),
        fetchWatchedEpisodes(title.id),
      ]);
      setWatched(seen);
      setAll(show.episodes);
      const patch = showPatch(title, show);
      if (Object.keys(patch).length) onCount(patch);
    }
    load().catch((e) => setError(message(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title.id]);

  const seasons = [...new Set(all?.map((e) => e.season))];
  const season = picked ?? seasons[0] ?? null;
  const episodes = all?.filter((e) => e.season === season) ?? null;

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
          <button key={n} className={season === n ? "active" : ""} onClick={() => setPicked(n)}>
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
