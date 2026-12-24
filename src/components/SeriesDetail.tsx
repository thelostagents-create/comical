import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth";
import {
  addMissingIssues,
  addMoreCharacters,
  addToLibrary,
  fetchMyRating,
  fetchSeriesReaderCount,
  getLibraryEntry,
  getProfile,
  getSeries,
  listIssues,
  listMyReadsForSeries,
  markRead,
  markUnread,
  removeFromLibrary,
  setLibraryStarred,
  updateLibraryStatus,
  upsertRating,
} from "../lib/data";
import type { Issue, LibraryEntry, LibraryStatus, Profile, Series } from "../types";
import { LIBRARY_STATUS_LABELS } from "../types";
import { Icon } from "./Icons";
import BlurbAudience from "./BlurbAudience";
import Modal from "./Modal";
import RatingStars from "./RatingStars";
import Reviews from "./Reviews";
import { Toast, useToast } from "./Toast";

const STATUS_OPTIONS: LibraryStatus[] = ["plan_to_read", "reading", "completed", "dropped"];

export default function SeriesDetail({
  seriesId,
  onBack,
  onOpenProfile,
}: {
  seriesId: string;
  onBack: () => void;
  onOpenProfile: (userId?: string) => void;
}) {
  const { profile } = useAuth();
  const [series, setSeries] = useState<Series | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [entry, setEntry] = useState<LibraryEntry | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  // Bumped after saving, so the average and reviews load again.
  const [saved, setSaved] = useState(0);
  const [myRating, setMyRating] = useState(0);
  const [myReview, setMyReview] = useState("");
  const [hideReview, setHideReview] = useState(false);
  const [rateError, setRateError] = useState("");
  const [showRate, setShowRate] = useState(false);
  const [addedBy, setAddedBy] = useState<Profile | null>(null);
  const [readerCount, setReaderCount] = useState(0);
  const [fetching, setFetching] = useState<"issues" | "characters" | null>(null);
  const triedIssues = useRef(new Set<string>());
  const [fetchNote, setFetchNote] = useState("");
  const { message, show } = useToast();

  async function reload() {
    if (!profile) return;
    const [s, i, e, reads, mine, readerTotal] = await Promise.all([
      getSeries(seriesId),
      listIssues(seriesId),
      getLibraryEntry(profile.id, seriesId),
      listMyReadsForSeries(profile.id, seriesId),
      fetchMyRating(profile.id, "series", seriesId),
      fetchSeriesReaderCount(seriesId),
    ]);
    setSeries(s);
    setIssues(i);
    setEntry(e);
    setReadIds(new Set(reads.map((r) => r.issue_id)));
    if (mine) {
      setMyRating(mine.rating);
      setMyReview(mine.review);
      setHideReview(mine.review_private ?? false);
    }
    setAddedBy(s.created_by ? await getProfile(s.created_by) : null);
    setReaderCount(readerTotal);
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seriesId, profile?.id]);

  async function toggleRead(issueId: string) {
    if (!profile) return;
    const isRead = readIds.has(issueId);
    const next = new Set(readIds);
    isRead ? next.delete(issueId) : next.add(issueId);
    setReadIds(next);
    if (isRead) await markUnread(profile.id, issueId);
    else await markRead(profile.id, issueId);
  }

  async function handleStatusChange(status: LibraryStatus) {
    if (!profile) return;
    if (!entry) {
      setEntry(await addToLibrary(profile.id, seriesId, status));
    } else {
      await updateLibraryStatus(entry.id, status);
      setEntry({ ...entry, status });
    }
  }

  async function handleRemove() {
    if (!entry) return;
    await removeFromLibrary(entry.id);
    setEntry(null);
  }

  async function handleToggleStar() {
    if (!entry) return;
    const starred = !entry.starred;
    setEntry({ ...entry, starred });
    await setLibraryStarred(entry.id, starred);
  }

  async function handleFetch(kind: "issues" | "characters") {
    if (!profile || !series) return;
    setFetching(kind);
    setFetchNote("");
    try {
      const note =
        kind === "issues"
          ? await addMissingIssues(series, profile.id)
          : await addMoreCharacters(series, profile.id, triedIssues.current);
      setIssues(await listIssues(seriesId));
      setFetchNote(note);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Couldn't reach Comic Vine.";
      setFetchNote(`${message} If you've done a lot of imports, try again in an hour.`);
    } finally {
      setFetching(null);
    }
  }

  async function submitRating() {
    if (!profile) return;
    setRateError("");
    try {
      await upsertRating({
        user_id: profile.id,
        target_type: "series",
        target_id: seriesId,
        rating: myRating,
        review: myReview.trim(),
        review_private: hideReview,
      });
    } catch (e) {
      setRateError(e instanceof Error ? e.message : "Couldn't save your rating.");
      return;
    }
    setShowRate(false);
    setSaved((n) => n + 1);
    show("Rating saved");
  }

  if (!series) return <div className="empty">Loading…</div>;

  const readCount = issues.filter((i) => readIds.has(i.id)).length;

  return (
    <div>
      <div className="detail-header">
        <button className="back" onClick={onBack}>
          <Icon name="back" />
        </button>
        <div className="page-title" style={{ margin: 0 }}>{series.title}</div>
      </div>

      <div className="card">
        <div style={{ display: "flex", gap: 14 }}>
          {series.cover_url ? (
            <img className="cover" style={{ width: 72, height: 100 }} src={series.cover_url} alt="" />
          ) : (
            <div className="cover" style={{ width: 72, height: 100 }}>
              {series.title.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sub">
              {series.publisher || "Unknown publisher"}
              {series.start_year ? ` · ${series.start_year}` : ""}
            </div>
            {series.description && <p style={{ fontSize: 13, color: "var(--text-dim)", margin: "6px 0 0" }}>{series.description}</p>}
            <Reviews target={{ kind: "series", id: seriesId }} name={series.title} version={saved} />
            {addedBy && (
              <button className="btn-link" style={{ padding: "6px 0 0" }} onClick={() => onOpenProfile(addedBy.id)}>
                Added by @{addedBy.username}
              </button>
            )}
          </div>
        </div>

        {readerCount > 0 && (
          <div className="sub" style={{ marginTop: 14 }}>
            {readerCount} {readerCount === 1 ? "Reader" : "Readers"}
          </div>
        )}

        <div className="tabs-inline" style={{ marginTop: 14, marginBottom: 0 }}>
          {STATUS_OPTIONS.map((s) => (
            <button key={s} className={entry?.status === s ? "active" : ""} onClick={() => handleStatusChange(s)}>
              {LIBRARY_STATUS_LABELS[s]}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <button className="btn-secondary" onClick={() => setShowRate(true)}>
            <Icon name="star" size={12} /> {myRating ? `Your rating: ${myRating}` : "Rate this series"}
          </button>
          {entry && (
            <>
              <button
                className={`star-toggle ${entry.starred ? "starred" : ""}`}
                onClick={handleToggleStar}
                aria-label={entry.starred ? "Unstar this series" : "Star this series"}
                title={entry.starred ? "Starred — shows first in your library" : "Star to show first in your library"}
              >
                <Icon name="star" size={16} />
              </button>
              <button className="btn-danger" onClick={handleRemove}>
                Remove from library
              </button>
            </>
          )}
        </div>
      </div>

      <div className="section-title">
        issues {issues.length > 0 && `· ${readCount}/${issues.length} read`}
      </div>

      {series.cover_url?.includes("comicvine") && (
        <div style={{ textAlign: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
            <button className="btn-secondary" disabled={fetching !== null} onClick={() => handleFetch("issues")}>
              {fetching === "issues" ? "Checking Comic Vine…" : "Get missing issues"}
            </button>
            <button className="btn-secondary" disabled={fetching !== null} onClick={() => handleFetch("characters")}>
              {fetching === "characters" ? "Getting characters…" : "Get more characters"}
            </button>
          </div>
          {fetchNote && <div className="sub" style={{ marginTop: 8 }}>{fetchNote}</div>}
        </div>
      )}

      <div className="card">
        {issues.length === 0 && <div className="empty">No issues logged yet.</div>}
        {issues.map((issue) => (
          <div className="issue-row" key={issue.id}>
            <span className="num">#{issue.issue_number}</span>
            <span className="title">{issue.title || `Issue ${issue.issue_number}`}</span>
            <button
              className={`read-toggle ${readIds.has(issue.id) ? "read" : ""}`}
              onClick={() => toggleRead(issue.id)}
              aria-label="Toggle read"
            >
              <Icon name="check" size={16} />
            </button>
          </div>
        ))}
      </div>

      <Toast message={message} />

      {showRate && (
        <Modal title={`Rate ${series.title}`} onClose={() => setShowRate(false)}>
          <RatingStars value={myRating} onChange={setMyRating} size={30} />
          <label className="field">
            <span>Review (optional)</span>
            <textarea value={myReview} onChange={(e) => setMyReview(e.target.value)} />
          </label>
          <BlurbAudience hidden={hideReview} onChange={setHideReview} note="Public: others can read it under See reviews and in the Feed." />
          {rateError && <div className="auth-error">{rateError}</div>}
          <div className="modal-actions">
            <button className="btn-secondary" onClick={() => setShowRate(false)}>
              Cancel
            </button>
            <button className="btn-primary" disabled={!myRating} onClick={submitRating}>
              Save
            </button>
          </div>
        </Modal>
      )}

    </div>
  );
}
