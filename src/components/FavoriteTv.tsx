import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import { updateProfile } from "../lib/data";
import { withCardDefaults } from "../lib/profileCard";
import { fetchWatchList, type WatchRow } from "../lib/watch";
import type { FavoriteTvPick, Profile } from "../types";
import { Icon } from "./Icons";
import Modal from "./Modal";
import WatchPoster from "./WatchPoster";

const MAX_FAVORITE_TV = 3;

// Up to three movies or shows on a profile. The picks are saved with the
// profile itself, so they show even when the TV journal is private.
export default function FavoriteTv({
  profile,
  isSelf,
  onChange,
  onOpenTitle,
}: {
  profile: Profile;
  isSelf: boolean;
  onChange: (profile: Profile) => void;
  onOpenTitle: (titleId: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const { refreshProfile } = useAuth();
  const picks = profile.card?.favoriteTv ?? [];

  async function save(next: FavoriteTvPick[]) {
    const card = { ...withCardDefaults(profile.card), favoriteTv: next };
    setError("");
    onChange({ ...profile, card });
    try {
      await updateProfile(profile.id, { card });
      // The TV tab reads the signed-in profile, so it needs the new picks too.
      await refreshProfile();
    } catch {
      onChange(profile);
      setError("Couldn't save that. Try again.");
    }
  }

  return (
    <>
      <div className="section-title">{isSelf ? "Your favorite TV" : "Favorite TV"}</div>
      {error && <div className="auth-error">{error}</div>}
      {picks.length === 0 && (
        <div className="empty">
          {isSelf ? "Nothing here yet. Add a movie or show from your TV list." : "No favorite TV yet."}
        </div>
      )}
      {(picks.length > 0 || isSelf) && (
        <div className="cover-grid">
          {picks.map((pick) => (
            // Only your own can be opened, since the title page is for editing.
            <div className="cover-tile favorite-tile" key={pick.id} onClick={() => isSelf && onOpenTitle(pick.id)}>
              {isSelf && (
                <button
                  className="favorite-tile-remove"
                  onClick={(e) => {
                    e.stopPropagation();
                    save(picks.filter((p) => p.id !== pick.id));
                  }}
                  aria-label={`Remove ${pick.title} from favorites`}
                >
                  <Icon name="close" size={11} />
                </button>
              )}
              <WatchPoster url={pick.posterUrl} title={pick.title} />
              <h3>{pick.title}</h3>
            </div>
          ))}
          {isSelf && picks.length < MAX_FAVORITE_TV && (
            <div className="cover-tile favorite-add-tile" onClick={() => setAdding(true)}>
              <div className="cover">
                <Icon name="plus" size={18} />
              </div>
              <h3>Add</h3>
            </div>
          )}
        </div>
      )}

      {adding && (
        <AddModal
          userId={profile.id}
          taken={new Set(picks.map((p) => p.id))}
          onClose={() => setAdding(false)}
          onAdd={(row) => {
            setAdding(false);
            save([...picks, { id: row.id, kind: row.kind, title: row.title, posterUrl: row.poster_url }]);
          }}
        />
      )}
    </>
  );
}

function AddModal({
  userId,
  taken,
  onClose,
  onAdd,
}: {
  userId: string;
  taken: Set<string>;
  onClose: () => void;
  onAdd: (row: WatchRow) => void;
}) {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<WatchRow[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchWatchList(userId).then(setRows, (e) => setError(e instanceof Error ? e.message : "Couldn't load your TV list."));
  }, [userId]);

  const q = query.trim().toLowerCase();
  const results = (rows ?? []).filter((r) => !taken.has(r.id) && r.title.toLowerCase().includes(q));

  return (
    <Modal title="Add favorite TV" onClose={onClose}>
      <label className="field">
        <span>Search your TV list</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Severance, Spider-Man…" autoFocus />
      </label>
      {error && <div className="auth-error">{error}</div>}
      <div>
        {results.map((row) => (
          <div className="card series-row" key={row.id} onClick={() => onAdd(row)}>
            <WatchPoster url={row.poster_url} title={row.title} />
            <div className="meta">
              <h3>{row.title}</h3>
              <div className="sub">
                {row.kind === "tv" ? "Show" : "Movie"}
                {row.year ? ` · ${row.year}` : ""}
              </div>
            </div>
          </div>
        ))}
        {rows !== null && results.length === 0 && (
          <div className="empty">{q ? "No matches in your TV list." : "Add something in the TV tab first."}</div>
        )}
      </div>
    </Modal>
  );
}
