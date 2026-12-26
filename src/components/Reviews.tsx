import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import { cleanLanguage } from "../lib/contentFilter";
import { timeAgo } from "../lib/format";
import { fetchReviews, setReviewVote, type Review, type Reviews as Data, type ReviewTarget, type Vote } from "../lib/reviews";
import Modal from "./Modal";
import RatingStars from "./RatingStars";
import StarFilter from "./StarFilter";

// The average out of 5 and a button that opens everyone's reviews.
// Change `version` to load again after saving your own rating or review.
export default function Reviews({ target, name, version }: { target: ReviewTarget; name: string; version: number }) {
  const { profile } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [open, setOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [error, setError] = useState("");
  const key = target.kind === "series" ? target.id : `${target.kind}:${target.imdbId}`;

  useEffect(() => {
    if (!profile) return;
    let stale = false;
    fetchReviews(target, profile.id).then(
      (next) => {
        if (stale) return;
        setData(next);
        setError("");
      },
      () => !stale && setError("Couldn't load reviews."),
    );
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version, open, profile?.id]);

  async function vote(review: Review, value: Vote) {
    const next = review.myVote === value ? 0 : value;
    const changed = {
      ...review,
      myVote: next,
      likes: review.likes - (review.myVote === 1 ? 1 : 0) + (next === 1 ? 1 : 0),
      dislikes: review.dislikes - (review.myVote === -1 ? 1 : 0) + (next === -1 ? 1 : 0),
    };
    const put = (r: Review) => setData((d) => d && { ...d, reviews: d.reviews.map((x) => (x.id === r.id ? r : x)) });
    setError("");
    put(changed);
    try {
      await setReviewVote(target, review.id, profile!.id, next);
    } catch {
      put(review);
      setError("Couldn't save your vote. Try again.");
    }
  }

  const count = data?.reviews.length ?? 0;
  const shown = data?.reviews.filter((r) => !stars || r.rating === stars) ?? [];

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <RatingStars value={data?.average ? Math.round(data.average) : 0} size={14} />
        <span className="sub" style={{ fontSize: 13 }}>
          {!data ? "…" : data.average ? `${data.average.toFixed(1)} out of 5 (${data.ratings})` : "No ratings yet"}
        </span>
      </div>
      <button
        className="btn-secondary"
        style={{ marginTop: 8 }}
        onClick={() => {
          setStars(0);
          setOpen(true);
        }}
      >
        See reviews{count ? ` (${count})` : ""}
      </button>
      {error && !open && <div className="auth-error">{error}</div>}

      {open && (
        <Modal title={`Reviews of ${name}`} onClose={() => setOpen(false)}>
          <div style={{ textAlign: "center" }}>
            <b style={{ fontSize: 28 }}>{data?.average ? data.average.toFixed(1) : "–"}</b>
            <span className="sub"> out of 5</span>
            <div className="sub">
              {data?.ratings ?? 0} {data?.ratings === 1 ? "rating" : "ratings"}
            </div>
          </div>
          {error && <div className="auth-error">{error}</div>}
          {data && !data.canVote && (
            <div className="review-note">Likes aren't set up yet: run 0020_review_votes.sql in Supabase.</div>
          )}
          {count > 0 && <StarFilter value={stars} onChange={setStars} />}
          {data && shown.length === 0 && (
            <div className="empty">{count ? `No written ${stars}★ reviews.` : "No written reviews yet."}</div>
          )}
          {data && shown.map((review) => {
            const own = review.author.id === profile?.id;
            return (
              <div className="card review" key={review.id}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {review.author.avatar_url ? (
                    <img className="avatar" src={review.author.avatar_url} alt="" />
                  ) : (
                    <div className="avatar">{review.author.username.slice(0, 2).toUpperCase()}</div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>{own ? "You" : review.author.nickname.trim() || review.author.username}</b>
                    <div className="sub">
                      @{review.author.username}
                      {review.at ? ` · ${timeAgo(review.at)}` : ""}
                    </div>
                  </div>
                  {review.rating && <RatingStars value={review.rating} size={12} />}
                </div>
                <p style={{ margin: "8px 0", fontSize: 14, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                  {cleanLanguage(review.text)}
                </p>
                {data.canVote && (
                  <div style={{ display: "flex", gap: 8 }}>
                    {(
                      [
                        [1, "👍", review.likes, "Like"],
                        [-1, "👎", review.dislikes, "Dislike"],
                      ] as const
                    ).map(([value, icon, total, label]) => (
                      <button
                        key={value}
                        className={`btn-secondary ${review.myVote === value ? "active" : ""}`}
                        disabled={own}
                        aria-pressed={review.myVote === value}
                        aria-label={`${label}, ${total}`}
                        onClick={() => vote(review, value)}
                      >
                        {icon} {total}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <div className="modal-actions">
            <button className="btn-secondary" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
