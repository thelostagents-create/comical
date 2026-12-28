import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import { timeAgo } from "../lib/format";
import { useJournalCover } from "../lib/useJournalCover";
import {
  episodeMinutes,
  fetchEpisodeHistory,
  fetchTitleInfo,
  fetchWatchList,
  plays,
  showPatch,
  timesWatched,
  tvmazeId,
  updateWatchTitle,
  type EpisodeRead,
  type WatchRow,
} from "../lib/watch";
import type { Profile } from "../types";
import { fetchShow } from "../lib/tvmaze";
import { Icon } from "./Icons";
import BlurbsHeading from "./BlurbsHeading";
import JournalTitle from "./JournalTitle";
import JournalVisibility from "./JournalVisibility";
import { CoverModal } from "./Journal";
import RatingStars from "./RatingStars";
import WatchCover from "./WatchCover";
import WatchPoster from "./WatchPoster";

const HISTORY_PAGE_SIZE = 50;
const HISTORY_HARD_CAP = 500;
const TOP_SHOWS = 6;
const NOTE = { fontSize: 12, color: "var(--text-dim)", margin: "8px 0 0" };

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="stat">
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}

// `owner` is set when reading someone else's journal, which is view-only.
export default function TvJournal({
  owner,
  onBack,
  onOpen,
}: {
  owner?: Profile;
  onBack: () => void;
  onOpen: (titleId: string) => void;
}) {
  const { profile } = useAuth();
  const { cover, save: saveCover, isSelf } = useJournalCover("tv", owner);
  const userId = owner?.id ?? profile?.id;
  const [showCoverModal, setShowCoverModal] = useState(false);
  const [rows, setRows] = useState<WatchRow[] | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showBlurbs, setShowBlurbs] = useState(false);
  const [episodes, setEpisodes] = useState<EpisodeRead[] | null>(null);
  const [exhausted, setExhausted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [minutesNote, setMinutesNote] = useState("");

  useEffect(() => {
    if (!userId) return;
    let stale = false;
    async function load() {
      const list = await fetchWatchList(userId!);
      if (stale) return;
      setRows(list);
      if (!isSelf) return;
      // Shows not yet refreshed from TVmaze, and movies with no running time saved.
      const behind = list.filter((r) =>
        r.kind === "tv"
          ? (!tvmazeId(r) || r.runtime_minutes == null) && (r.watchedCount > 0 || timesWatched(r, r.watchedCount) > 0)
          : plays(r) > 0 && r.runtime_minutes == null,
      );
      for (const row of behind) {
        if (row.runtime_minutes === undefined) return setMinutesNote("To count minutes, run 0017_tv_journal.sql in Supabase.");
        try {
          let patch: ReturnType<typeof showPatch>;
          if (row.kind === "tv") {
            patch = showPatch(row, await fetchShow(row.imdb_id, row.title));
          } else {
            const { runtime } = await fetchTitleInfo(row.imdb_id);
            if (runtime === undefined) {
              setMinutesNote("To count minutes, update the omdb function in Supabase.");
              continue;
            }
            patch = { runtime_minutes: runtime };
          }
          if (stale) return;
          await updateWatchTitle(row.id, patch);
          setRows((prev) => prev!.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
        } catch (e) {
          // One title that can't be looked up shouldn't stop the rest.
          if (!stale) setError(message(e));
        }
      }
    }
    load().catch((e) => setError(message(e)));
    return () => {
      stale = true;
    };
  }, [userId, isSelf]);

  async function loadHistory() {
    setLoading(true);
    try {
      const page = await fetchEpisodeHistory(userId!, HISTORY_PAGE_SIZE, episodes?.length ?? 0);
      setEpisodes([...(episodes ?? []), ...page]);
      setExhausted(page.length < HISTORY_PAGE_SIZE);
    } catch (e) {
      setError(message(e));
    }
    setLoading(false);
  }

  const all = rows ?? [];
  const shows = all.filter((r) => r.kind === "tv");
  const movies = all.filter((r) => r.kind === "movie" && plays(r) > 0);
  const blurbs = all.filter((r) => r.review).sort((a, b) => (b.reviewed_at ?? "").localeCompare(a.reviewed_at ?? ""));
  const rated = all.filter((r) => r.rating);
  const average = rated.length ? (rated.reduce((sum, r) => sum + r.rating!, 0) / rated.length).toFixed(1) : "–";
  const topShows = shows.filter((r) => r.watchedCount > 0).sort((a, b) => b.watchedCount - a.watchedCount).slice(0, TOP_SHOWS);
  const count = (value: number) => (rows ? value : "–");
  // Visitors see each thing watched once, newest first, instead of the history.
  const seen = all
    .filter((r) => r.watchedCount > 0 || timesWatched(r, r.watchedCount) > 0)
    .sort((a, b) => (b.finished_at ?? b.added_at).localeCompare(a.finished_at ?? a.added_at));
  const blurbsOpen = isSelf || showBlurbs;
  const watchedEpisodes = all.reduce((sum, r) => sum + r.watchedCount, 0);
  const minutes = Math.round(all.reduce((sum, r) => sum + plays(r) * episodeMinutes(r), 0));
  // A total with titles still to be looked up would read as too low.
  const waiting = !rows || (isSelf && all.some((r) => plays(r) > 0 && r.runtime_minutes == null));
  const unlisted = all.filter((r) => plays(r) > 0 && (isSelf ? r.runtime_minutes === 0 : !r.runtime_minutes)).length;

  return (
    <div>
      <div className="detail-header">
        <button className="back" onClick={onBack} aria-label="Back">
          <Icon name="back" />
        </button>
        <JournalTitle journal="tv" owner={owner} />
      </div>

      {error && <div className="auth-error">{error}</div>}

      {isSelf && <JournalVisibility journal="tv" />}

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
          {isSelf && (
            <button className="icon-btn journal-cover-edit" onClick={() => setShowCoverModal(true)} aria-label="Edit journal cover">
              <Icon name="edit" size={15} />
            </button>
          )}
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
          <Stat value={waiting ? "–" : (minutes / 60).toLocaleString(undefined, { maximumFractionDigits: 1 })} label="Hours" />
          <Stat value={rows ? average : "–"} label="Avg rating" />
        </div>
      </div>

      {isSelf && (
        <>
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
        </>
      )}

      <BlurbsHeading isSelf={isSelf} count={blurbs.length} open={showBlurbs} onToggle={() => setShowBlurbs(!showBlurbs)} />
      {blurbsOpen && rows !== null && blurbs.length === 0 && (
        <div className="empty">
          Nothing here yet.
          <br />
          {isSelf ? "Write a blurb on a movie or show and it'll show up here." : ""}
        </div>
      )}
      {blurbsOpen && blurbs.map((r) => (
        <div className="card blurb-card" key={r.id} onClick={() => onOpen(r.id)}>
          <div className="blurb-head">
            <span className="blurb-label">{r.title}</span>
            <RatingStars value={r.rating ?? 0} size={12} />
          </div>
          <p className="blurb-review">"{r.review}"</p>
          {r.reviewed_at && (
            <div className="when">
              {timeAgo(r.reviewed_at)}
              {r.review_private ? " · private" : ""}
            </div>
          )}
        </div>
      ))}

      {isSelf ? (
        <>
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
        </>
      ) : (
        <>
          <div className="section-title">everything they've watched</div>
          {rows !== null && seen.length === 0 && <div className="empty">Nothing here yet.</div>}
          <div className="cover-grid">
            {seen.map((r) => (
              <div className="cover-tile" key={r.id} onClick={() => onOpen(r.id)}>
                <WatchCover row={r} />
                <h3>{r.title}</h3>
                <div className="tile-meta">
                  <span>{r.kind === "movie" ? "Movie" : "Show"}</span>
                  {r.rating && <span>{r.rating}★</span>}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {showCoverModal && (
        <CoverModal
          initial={cover ?? ""}
          onClose={() => setShowCoverModal(false)}
          onSaved={(url) => {
            saveCover(url);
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
  // Empty for a movie.
  episodes: { season: number; episode: number }[];
}

// "Season 1 · Episodes 1-9" for one season; "Seasons 1-3 · 24 episodes" for more.
function describeRun(watched: { season: number; episode: number }[]) {
  const seasons = [...new Set(watched.map((w) => w.season))].sort((a, b) => a - b);
  const numbers = watched.map((w) => w.episode);
  if (seasons.length === 1) {
    const min = Math.min(...numbers);
    const max = Math.max(...numbers);
    return `Season ${seasons[0]} · ${min === max ? `Episode ${min}` : `Episodes ${min}-${max}`}`;
  }
  const unbroken = seasons[seasons.length - 1] - seasons[0] === seasons.length - 1;
  const list = unbroken ? `${seasons[0]}-${seasons[seasons.length - 1]}` : seasons.join(", ");
  return `Seasons ${list} · ${watched.length} episodes`;
}

// Episodes and finished movies, newest first, with a run through one show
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
        ? [{ key: `${e.title_id}:${e.season}:${e.episode}`, row, at: e.watched_at, episodes: [{ season: e.season, episode: e.episode }] }]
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
    if (last && last.row.id === item.row.id) last.episodes.push(...item.episodes);
    else groups.push({ ...item, episodes: [...item.episodes] });
  }

  if (groups.length === 0) {
    return <div className="empty">Nothing here yet.</div>;
  }

  return (
    <>
      {groups.map((g) => {
        const what = g.episodes.length === 0 ? "Movie" : describeRun(g.episodes);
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
