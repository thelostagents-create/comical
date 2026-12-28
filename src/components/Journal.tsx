import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import {
  fetchCharacterRuns,
  fetchCharactersByIds,
  fetchLibrary,
  fetchMyBlurbs,
  fetchReadCharacterAppearances,
  fetchReadHistory,
  profileStats,
  type Blurb,
  type LibraryRow,
  type ReadHistoryEntry,
} from "../lib/data";
import { getCharacterImageOverride } from "../lib/characterImagePrefs";
import { useJournalCover } from "../lib/useJournalCover";
import { timeAgo } from "../lib/format";
import type { Character, Profile, Series } from "../types";
import EditCharacterImageModal from "./EditCharacterImageModal";
import { Icon } from "./Icons";
import BlurbsHeading from "./BlurbsHeading";
import JournalTitle from "./JournalTitle";
import JournalVisibility from "./JournalVisibility";
import ImageField from "./ImageField";
import Modal from "./Modal";
import RatingStars from "./RatingStars";

// Kept small so the first page never causes lag — each page is a cheap
// indexed query regardless of how much history exists, but the payload/DOM
// cost per page adds up.
const HISTORY_PAGE_SIZE = 50;
// Comfortably past what anyone will realistically page through, without
// inviting an unbounded scroll.
const HISTORY_HARD_CAP = 500;

// `owner` is set when reading someone else's journal, which is view-only.
export default function Journal({
  owner,
  onBack,
  onOpenSeries,
}: {
  owner?: Profile;
  onBack: () => void;
  onOpenSeries: (seriesId: string) => void;
}) {
  const { profile } = useAuth();
  const { cover, save: saveCover, isSelf } = useJournalCover("comics", owner);
  const userId = owner?.id ?? profile?.id;
  const [readCount, setReadCount] = useState(0);
  const [seriesCount, setSeriesCount] = useState(0);
  const [topCharacters, setTopCharacters] = useState<(Character & { issuesRead: number })[]>([]);
  const [blurbs, setBlurbs] = useState<Blurb[] | null>(null);
  const [showCoverModal, setShowCoverModal] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [openCharacter, setOpenCharacter] = useState<Character | null>(null);
  const [characterRuns, setCharacterRuns] = useState<LibraryRow[] | null>(null);
  const [runsPage, setRunsPage] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [showBlurbs, setShowBlurbs] = useState(false);
  const [readHistory, setReadHistory] = useState<ReadHistoryEntry[] | null>(null);
  const [historyExhausted, setHistoryExhausted] = useState(false);
  const [loadingMoreHistory, setLoadingMoreHistory] = useState(false);

  async function toggleHistory() {
    if (!userId) return;
    setShowHistory((prev) => !prev);
    if (readHistory === null) {
      const page = await fetchReadHistory(userId, HISTORY_PAGE_SIZE, 0);
      setReadHistory(page);
      setHistoryExhausted(page.length < HISTORY_PAGE_SIZE);
    }
  }

  async function loadMoreHistory() {
    if (!userId || readHistory === null) return;
    setLoadingMoreHistory(true);
    const page = await fetchReadHistory(userId, HISTORY_PAGE_SIZE, readHistory.length);
    setReadHistory((prev) => [...(prev ?? []), ...page]);
    setHistoryExhausted(page.length < HISTORY_PAGE_SIZE);
    setLoadingMoreHistory(false);
  }

  useEffect(() => {
    if (!userId) return;
    (async () => {
      const [stats, myBlurbs, appearances] = await Promise.all([
        profileStats(userId),
        fetchMyBlurbs(userId),
        fetchReadCharacterAppearances(userId),
      ]);
      setReadCount(stats.readCount);
      setSeriesCount(stats.seriesCount);
      setBlurbs(myBlurbs);

      // Only characters Comic Vine actually lists in an issue you've marked
      // read — no more guessing a character's presence from series titles.
      const issuesReadByCharacter = new Map<string, number>();
      for (const a of appearances) {
        issuesReadByCharacter.set(a.characterId, (issuesReadByCharacter.get(a.characterId) ?? 0) + 1);
      }

      const characters = await fetchCharactersByIds([...issuesReadByCharacter.keys()]);
      const charsWithStats = characters
        .map((c) => ({ ...c, issuesRead: issuesReadByCharacter.get(c.id) ?? 0 }))
        .sort((a, b) => b.issuesRead - a.issuesRead)
        .slice(0, 6);
      setTopCharacters(charsWithStats);
    })();
  }, [userId]);

  async function openCharacterRuns(c: Character) {
    if (!userId) return;
    setOpenCharacter(c);
    setCharacterRuns(null);
    setRunsPage(0);
    const library = await fetchLibrary(userId);
    setCharacterRuns(await fetchCharacterRuns(userId, c, library));
  }

  return (
    <div>
      <div className="detail-header">
        <button className="back" onClick={onBack} aria-label="Back">
          <Icon name="back" />
        </button>
        <JournalTitle journal="comics" owner={owner} />
      </div>

      {isSelf && <JournalVisibility journal="comics" />}

      <div className="card journal-header">
        <div className="journal-cover">
          {cover ? (
            <img src={cover} alt="" />
          ) : (
            <div className="journal-cover-placeholder">
              <Icon name="sparkle" size={26} />
            </div>
          )}
          {isSelf && (
            <button className="icon-btn journal-cover-edit" onClick={() => setShowCoverModal(true)} aria-label="Edit journal cover">
              <Icon name="edit" size={15} />
            </button>
          )}
        </div>

        <div className="stats-row journal-stats">
          <div className="stat">
            <b>{readCount}</b>
            <span>Issues read</span>
          </div>
          <div className="stat">
            <b>{seriesCount}</b>
            <span>Series</span>
          </div>
          <div className="stat">
            <b>{blurbs?.length ?? 0}</b>
            <span>Blurbs</span>
          </div>
        </div>
      </div>

      <div className="section-title">most-read characters</div>
      {topCharacters.length === 0 ? (
        <div className="empty">
          Nothing here yet.
          <br />
          {isSelf
            ? 'This only counts characters Comic Vine lists in an issue you\'ve read — add a comic via "Search Comic Vine" (not a manual entry) and mark some issues read to see them here.'
            : ""}
        </div>
      ) : (
        <div className="character-grid">
          {topCharacters.map((c) => {
            const displayImage = (isSelf ? getCharacterImageOverride(c.id) : null) ?? c.image_url;
            return (
            <div className="character-tile" key={c.id} onClick={() => openCharacterRuns(c)}>
              {isSelf && (
                <button
                  className="character-tile-edit"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingCharacter(c);
                  }}
                  aria-label={`Edit ${c.name}'s photo`}
                >
                  <Icon name="edit" size={11} />
                </button>
              )}
              {displayImage ? (
                <img className="avatar" src={displayImage} alt="" loading="lazy" />
              ) : (
                <div className="avatar">{c.name.slice(0, 2).toUpperCase()}</div>
              )}
              <h3>{c.name}</h3>
              <div className="character-meta">
                <Icon name="book" size={9} />
                {c.issuesRead} {c.issuesRead === 1 ? "issue" : "issues"}
              </div>
            </div>
            );
          })}
        </div>
      )}

      <BlurbsHeading isSelf={isSelf} count={blurbs?.length ?? 0} open={showBlurbs} onToggle={() => setShowBlurbs(!showBlurbs)} />
      {(isSelf || showBlurbs) && blurbs === null && <div className="empty">Loading…</div>}
      {(isSelf || showBlurbs) && blurbs !== null && blurbs.length === 0 && (
        <div className="empty">
          Nothing here yet.
          <br />
          {isSelf ? "Rate a series or issue with a note and it'll show up here." : ""}
        </div>
      )}
      {(isSelf || showBlurbs) &&
        blurbs !== null &&
        blurbs.map((b) => (
          <div
            className="card blurb-card"
            key={b.id}
            onClick={() => b.targetType === "series" && onOpenSeries(b.targetId)}
          >
            <div className="blurb-head">
              <span className="blurb-label">{b.label}</span>
              <RatingStars value={b.rating} size={12} />
            </div>
            <p className="blurb-review">"{b.review}"</p>
            <div className="when">
              {timeAgo(b.at)}
              {b.private ? " · private" : ""}
            </div>
          </div>
        ))}

      <div className="section-title" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>{isSelf ? "everything you've read" : "everything they've read"}</span>
        <button className="btn-link" onClick={toggleHistory}>
          {showHistory ? "Hide" : "Show"}
        </button>
      </div>
      {showHistory && (
        <>
          {readHistory === null && <div className="empty">Loading…</div>}
          {readHistory !== null && readHistory.length === 0 && (
            <div className="empty">{isSelf ? "Nothing here yet — mark an issue read to see it show up here." : "Nothing here yet."}</div>
          )}
          {readHistory &&
            groupReadHistory(readHistory).map((entry) => (
              <div className="card series-row" key={entry.id} onClick={() => onOpenSeries(entry.series.id)}>
                {entry.series.cover_url ? (
                  <img className="cover" src={entry.series.cover_url} alt="" loading="lazy" />
                ) : (
                  <div className="cover">{entry.series.title.slice(0, 2).toUpperCase()}</div>
                )}
                <div className="meta">
                  <h3>{entry.series.title}</h3>
                  <div className="sub">
                    {entry.issueLabel} · {timeAgo(entry.readAt)}
                  </div>
                </div>
              </div>
            ))}
          {readHistory !== null && readHistory.length > 0 && !historyExhausted && readHistory.length < HISTORY_HARD_CAP && (
            <button
              className="btn-secondary"
              style={{ width: "100%", marginTop: 4 }}
              disabled={loadingMoreHistory}
              onClick={loadMoreHistory}
            >
              {loadingMoreHistory ? "Loading…" : `Show ${HISTORY_PAGE_SIZE} more`}
            </button>
          )}
          {readHistory !== null && readHistory.length >= HISTORY_HARD_CAP && (
            <div className="sub" style={{ margin: "8px 0 0" }}>
              Showing your {HISTORY_HARD_CAP} most recently read issues.
            </div>
          )}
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

      {editingCharacter && (
        <EditCharacterImageModal
          character={editingCharacter}
          onClose={() => setEditingCharacter(null)}
          onSaved={(imageUrl) => {
            setTopCharacters((prev) => prev.map((c) => (c.id === editingCharacter.id ? { ...c, image_url: imageUrl } : c)));
            setEditingCharacter(null);
          }}
        />
      )}

      {openCharacter && (
        <Modal title={`${openCharacter.name}'s runs`} onClose={() => setOpenCharacter(null)}>
          {characterRuns === null && <div className="empty">Loading…</div>}
          {characterRuns !== null && characterRuns.length === 0 && (
            <div className="empty">No comic runs read with {openCharacter.name} yet.</div>
          )}
          {characterRuns?.slice(runsPage * 3, runsPage * 3 + 3).map((row) => (
            <div
              className="card series-row"
              key={row.id}
              onClick={() => {
                setOpenCharacter(null);
                onOpenSeries(row.series_id);
              }}
            >
              {row.series.cover_url ? (
                <img className="cover" src={row.series.cover_url} alt="" loading="lazy" />
              ) : (
                <div className="cover">{row.series.title.slice(0, 2).toUpperCase()}</div>
              )}
              <div className="meta">
                <h3>{row.series.title}</h3>
                <div className="sub">{row.series.publisher || "—"}</div>
              </div>
            </div>
          ))}
          {characterRuns !== null && characterRuns.length > 3 && (
            <div className="runs-pager">
              <button
                className="icon-btn"
                disabled={runsPage === 0}
                onClick={() => setRunsPage((p) => Math.max(0, p - 1))}
                aria-label="Previous"
              >
                <Icon name="chevron-up" size={15} />
              </button>
              <span>
                {runsPage * 3 + 1}–{Math.min(runsPage * 3 + 3, characterRuns.length)} of {characterRuns.length}
              </span>
              <button
                className="icon-btn"
                disabled={(runsPage + 1) * 3 >= characterRuns.length}
                onClick={() => setRunsPage((p) => p + 1)}
                aria-label="Next"
              >
                <Icon name="chevron-down" size={15} />
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

interface GroupedReadHistoryEntry {
  id: string;
  series: Series;
  readAt: string;
  issueLabel: string;
}

// Collapse a run of consecutive same-series reads (e.g. a binge through
// issues 1-5 in one sitting) into a single "Issues 1-5" row dated to the
// most recent read in that run, instead of one row per issue.
function groupReadHistory(entries: { id: string; readAt: string; issue: { issue_number: string }; series: Series }[]): GroupedReadHistoryEntry[] {
  const groups: { id: string; series: Series; readAt: string; issueNumbers: string[] }[] = [];
  for (const entry of entries) {
    const last = groups[groups.length - 1];
    if (last && last.series.id === entry.series.id) {
      last.issueNumbers.push(entry.issue.issue_number);
    } else {
      groups.push({ id: entry.id, series: entry.series, readAt: entry.readAt, issueNumbers: [entry.issue.issue_number] });
    }
  }
  return groups.map((g) => ({
    id: g.id,
    series: g.series,
    readAt: g.readAt,
    issueLabel: formatIssueLabel(g.issueNumbers),
  }));
}

function formatIssueLabel(numbers: string[]): string {
  if (numbers.length === 1) return `Issue ${numbers[0]}`;
  const parsed = numbers.map((n) => Number(n));
  if (parsed.every((n) => Number.isFinite(n))) {
    const min = Math.min(...parsed);
    const max = Math.max(...parsed);
    return min === max ? `Issue ${min}` : `Issues ${min}-${max}`;
  }
  return `Issues ${numbers.join(", ")}`;
}

export function CoverModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: string;
  onClose: () => void;
  onSaved: (url: string) => void;
}) {
  const [url, setUrl] = useState(initial);
  return (
    <Modal title="Journal cover" onClose={onClose}>
      <ImageField label="Cover image" value={url} onChange={setUrl} folder="journal" />
      <div className="modal-actions">
        <button className="btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button className="btn-primary" onClick={() => onSaved(url.trim())}>
          Save
        </button>
      </div>
    </Modal>
  );
}
