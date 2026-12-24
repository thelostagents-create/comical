import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import { timeAgo } from "../lib/format";
import { getJournalCover, setJournalCover } from "../lib/journalPrefs";
import {
  fetchEpisodeHistory,
  fetchTitleInfo,
  fetchWatchList,
  updateWatchTitle,
  type EpisodeRead,
  type WatchRow,
} from "../lib/watch";
import { Icon } from "./Icons";
import { CoverModal } from "./Journal";
import RatingStars from "./RatingStars";
import WatchCover from "./WatchCover";
import WatchPoster from "./WatchPoster";

const HISTORY_PAGE_SIZE = 50;
const HISTORY_HARD_CAP = 500;
const TOP_SHOWS = 6;
const NOTE = { fontSize: 12, color: "var(--text-dim)", margin: "8px 0 0" };

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

// How many times a title's running time counts: once per episode, or once for a finished movie.
const plays = (r: WatchRow) => (r.kind === "tv" ? r.watchedCount : r.status === "completed" ? 1 : 0);

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="stat">
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}

export default function TvJournal({ onBack, onOpen }: { onBack: () => void; onOpen: (titleId: string) => void }) {
  const { profile } = useAuth();
  const [cover, setCover] = useState(getJournalCover("tv"));
  const [showCoverModal, setShowCoverModal] = useState(false);
  const [rows, setRows] = useState<WatchRow[] | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [episodes, setEpisodes] = useState<EpisodeRead[] | null>(null);
  const [exhausted, setExhausted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [minutesNote, setMinutesNote] = useState("");

  useEffect(() => {
    if (!profile) return;
    let stale = false;
    async function load() {
      const list = await fetchWatchList(profile!.id);
      if (stale) return;
      setRows(list);
      // Titles added before running times were saved get theirs looked up once.
      for (const row of list.filter((r) => plays(r) > 0 && r.runtime_minutes == null)) {
        if (row.runtime_minutes === undefined) return setMinutesNote("To count minutes, run 0017_tv_journal.sql in Supabase.");
        const { runtime } = await fetchTitleInfo(row.imdb_id);
        if (stale) return;
        if (runtime === undefined) return setMinutesNote("To count minutes, update the omdb function in Supabase.");
        await updateWatchTitle(row.id, { runtime_minutes: runtime });
        setRows((prev) => prev!.map((r) => (r.id === row.id ? { ...r, runtime_minutes: runtime } : r)));
      }
    }
    load().catch((e) => setError(message(e)));
    return () => {
      stale = true;
    };
  }, [profile]);

  async function loadHistory() {
    setLoading(true);
    try {
      const page = await fetchEpisodeHistory(HISTORY_PAGE_SIZE, episodes?.length ?? 0);
      setEpisodes([...(episodes ?? []), ...page]);
      setExhausted(page.length < HISTORY_PAGE_SIZE);
    } catch (e) {
      setError(message(e));
    }
    setLoading(false);
  }

  const all = rows ?? [];
  const shows = all.filter((r) => r.kind === "tv");
  const movies = all.filter((r) => r.kind === "movie" && r.status === "completed");
  const blurbs = all.filter((r) => r.review).sort((a, b) => (b.reviewed_at ?? "").localeCompare(a.reviewed_at ?? ""));
  const rated = all.filter((r) => r.rating);
  const average = rated.length ? (rated.reduce((sum, r) => sum + r.rating!, 0) / rated.length).toFixed(1) : "–";
  const topShows = shows.filter((r) => r.watchedCount > 0).sort((a, b) => b.watchedCount - a.watchedCount).slice(0, TOP_SHOWS);
  const count = (value: number) => (rows ? value : "–");
  const watchedEpisodes = all.reduce((sum, r) => sum + r.watchedCount, 0);
  const minutes = all.reduce((sum, r) => sum + plays(r) * (r.runtime_minutes ?? 0), 0);
  // A total with titles still to be looked up would read as too low.
  const waiting = !rows || all.some((r) => plays(r) > 0 && r.runtime_minutes == null);
  const unlisted = all.filter((r) => plays(r) > 0 && r.runtime_minutes === 0).length;

  return (
    <div>
      <div className="detail-header">
        <button className="back" onClick={onBack} aria-label="Back">
          <Icon name="back" />
        </button>
        <div className="page-title" style={{ margin: 0 }}>TV Journal</div>
      </div>

      {error && <div className="auth-error">{error}</div>}

      <div className="card journal-header">
        {/* Narrower on small phones, so long minute totals fit beside it. */}
        <div className="journal-cover" style={{ width: "min(200px, 52%)" }}>
          {cover ? (
            <img src={cover} alt="" />
          ) : (
            <div className="journal-cover-placeholder">
              <Icon name="tv" size={26} />
            </div>
          )}
          <button className="icon-btn journal-cover-edit" onClick={() => setShowCoverModal(true)} aria-label="Edit journal cover">
            <Icon name="edit" size={15} />
          </button>
        </div>

        <div className="stats-row journal-stats" style={{ gap: 16 }}>
          <Stat value={waiting ? "–" : minutes.toLocaleString()} label="Minutes watched" />
          <Stat value={count(movies.length)} label="Movies" />
          <Stat value={count(shows.length)} label="Shows" />
          <Stat value={count(blurbs.length)} label="Blurbs" />
        </div>
      </div>

      {minutesNote && <div style={NOTE}>{minutesNote}</div>}
      {unlisted > 0 && (
        <div style={NOTE}>
          Minutes leave out {unlisted} {unlisted === 1 ? "title" : "titles"} with no running time listed.
        </div>
      )}

      <div className="section-title">by the numbers</div>
      <div className="card">
        <div className="stats-row" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, margin: 0 }}>
          <Stat value={count(watchedEpisodes)} label="Episodes" />
          <Stat value={waiting ? "–" : Math.round(minutes / 60).toLocaleString()} label="Hours" />
          <Stat value={count(shows.filter((r) => r.status === "completed").length)} label="Shows finished" />
          <Stat value={count(shows.filter((r) => r.status === "watching").length)} label="Watching" />
          <Stat value={count(all.filter((r) => r.status === "plan_to_watch").length)} label="Plan to watch" />
          <Stat value={count(all.filter((r) => r.status === "dropped").length)} label="Dropped" />
          <Stat value={count(rated.length)} label="Rated" />
          <Stat value={count(all.filter((r) => r.starred).length)} label="Favorites" />
          <Stat value={rows ? average : "–"} label="Avg rating" />
        </div>
      </div>

      <div className="section-title">most-watched shows</div>
      {topShows.length === 0 ? (
        <div className="empty">
          Nothing here yet.
          <br />
          Tick off some episodes to see your shows here.
        </div>
      ) : (
        <div className="cover-grid">
          {topShows.map((r) => (
            <div className="cover-tile" key={r.id} onClick={() => onOpen(r.id)}>
              <WatchCover row={r} />
              <h3>{r.title}</h3>
              <div className="tile-meta">
                <span>
                  {r.watchedCount} {r.watchedCount === 1 ? "episode" : "episodes"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="section-title">your blurbs</div>
      {rows !== null && blurbs.length === 0 && (
        <div className="empty">
          Nothing here yet.
          <br />
          Write a blurb on a movie or show and it'll show up here.
        </div>
      )}
      {blurbs.map((r) => (
        <div className="card blurb-card" key={r.id} onClick={() => onOpen(r.id)}>
          <div className="blurb-head">
            <span className="blurb-label">{r.title}</span>
            <RatingStars value={r.rating ?? 0} size={12} />
          </div>
          <p className="blurb-review">"{r.review}"</p>
          {r.reviewed_at && <div className="when">{timeAgo(r.reviewed_at)}</div>}
        </div>
      ))}

      <div className="section-title" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>everything you've watched</span>
        <button
          className="btn-link"
          onClick={() => {
            setShowHistory(!showHistory);
            if (episodes === null && !loading) loadHistory();
          }}
        >
          {showHistory ? "Hide" : "Show"}
        </button>
      </div>
      {showHistory && (
        <>
          {(episodes === null || rows === null) && !error && <div className="empty">Loading…</div>}
          {episodes !== null && rows !== null && (
            <History rows={rows} episodes={episodes} complete={exhausted} onOpen={onOpen} />
          )}
          {episodes !== null && !exhausted && episodes.length < HISTORY_HARD_CAP && (
            <button className="btn-secondary" style={{ width: "100%", marginTop: 4 }} disabled={loading} onClick={loadHistory}>
              {loading ? "Loading…" : "Show more"}
            </button>
          )}
          {episodes !== null && episodes.length >= HISTORY_HARD_CAP && (
            <div className="sub" style={{ margin: "8px 0 0" }}>
              Showing your {HISTORY_HARD_CAP} most recently watched episodes.
            </div>
          )}
        </>
      )}

      {showCoverModal && (
        <CoverModal
          initial={cover ?? ""}
          onClose={() => setShowCoverModal(false)}
          onSaved={(url) => {
            setJournalCover(url || null, "tv");
            setCover(url || null);
            setShowCoverModal(false);
          }}
        />
      )}
    </div>
  );
}

interface Entry {
  key: string;
  row: WatchRow;
  at: string;
  season?: number;
  episodes: number[];
}

// Episodes and finished movies, newest first, with a run through one season
// (a binge, or "Mark season watched") collapsed into a single line.
function History({
  rows,
  episodes,
  complete,
  onOpen,
}: {
  rows: WatchRow[];
  episodes: EpisodeRead[];
  complete: boolean;
  onOpen: (titleId: string) => void;
}) {
  const byId = new Map(rows.map((r) => [r.id, r]));
  // Movies older than the last episode loaded wait for the next page.
  const oldest = complete ? "" : (episodes[episodes.length - 1]?.watched_at ?? "");
  const items: Entry[] = [
    ...episodes.flatMap((e) => {
      const row = byId.get(e.title_id);
      return row
        ? [{ key: `${e.title_id}:${e.season}:${e.episode}`, row, at: e.watched_at, season: e.season, episodes: [e.episode] }]
        : [];
    }),
    ...rows
      .filter((r) => r.kind === "movie" && r.status === "completed")
      .map((row) => ({ key: row.id, row, at: row.finished_at ?? row.added_at, episodes: [] })),
  ]
    .filter((item) => item.at >= oldest)
    .sort((a, b) => b.at.localeCompare(a.at));

  const groups: Entry[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.row.id === item.row.id && last.season === item.season) last.episodes.push(...item.episodes);
    else groups.push({ ...item, episodes: [...item.episodes] });
  }

  if (groups.length === 0) {
    return <div className="empty">Nothing here yet — tick off an episode or mark a movie watched.</div>;
  }

  return (
    <>
      {groups.map((g) => {
        const min = Math.min(...g.episodes);
        const max = Math.max(...g.episodes);
        const what =
          g.season === undefined
            ? "Movie"
            : `Season ${g.season} · ${min === max ? `Episode ${min}` : `Episodes ${min}-${max}`}`;
        return (
          <div className="card series-row" key={g.key} onClick={() => onOpen(g.row.id)}>
            <WatchPoster url={g.row.poster_url} title={g.row.title} />
            <div className="meta">
              <h3>{g.row.title}</h3>
              <div className="sub">
                {what} · {timeAgo(g.at)}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
