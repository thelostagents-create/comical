import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import { addWatchTitle, fetchWatchList, getWatchTitle, tvmazeId, type WatchTitle } from "../lib/watch";
import { Icon } from "./Icons";
import Reviews from "./Reviews";
import { Credit } from "./Watch";
import WatchPoster from "./WatchPoster";

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

// A movie or show opened from someone else's journal. If it's already on your
// list you go straight to your own page for it.
export default function TitlePreview({
  titleId,
  onBack,
  onOpenOwn,
}: {
  titleId: string;
  onBack: () => void;
  onOpenOwn: (titleId: string) => void;
}) {
  const { profile } = useAuth();
  const [title, setTitle] = useState<WatchTitle | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!profile) return;
    let stale = false;
    async function load() {
      const [theirs, mine] = await Promise.all([getWatchTitle(titleId), fetchWatchList(profile!.id)]);
      if (stale) return;
      const own = mine.find(
        (r) => r.kind === theirs.kind && (r.imdb_id === theirs.imdb_id || (!!tvmazeId(theirs) && tvmazeId(r) === tvmazeId(theirs))),
      );
      if (own) onOpenOwn(own.id);
      else setTitle(theirs);
    }
    load().catch((e) => !stale && setError(message(e)));
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titleId, profile?.id]);

  async function add() {
    if (!profile || !title) return;
    setBusy(true);
    setError("");
    try {
      const added = await addWatchTitle(profile.id, {
        imdbId: title.imdb_id,
        tvmazeId: tvmazeId(title),
        kind: title.kind,
        title: title.title,
        year: title.year ?? "",
        posterUrl: title.poster_url,
      });
      onOpenOwn(added.id);
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  }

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
            <Reviews target={{ kind: title.kind, imdbId: title.imdb_id }} name={title.title} version={0} />
            <button className="btn-primary" style={{ width: "100%", marginTop: 14 }} disabled={busy} onClick={add}>
              {busy ? "Adding…" : "Add to my list"}
            </button>
          </div>
          <Credit />
        </>
      )}
    </div>
  );
}
