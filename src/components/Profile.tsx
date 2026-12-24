import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import {
  addFavoriteSeries,
  fetchFavoriteSeries,
  fetchFollowerProfiles,
  fetchFollowers,
  fetchFollowing,
  fetchFollowingProfiles,
  fetchLibrary,
  follow,
  getProfile,
  MAX_FAVORITE_SERIES,
  profileStats,
  removeFavoriteSeries,
  unfollow,
  updateProfile,
  type FavoriteSeriesRow,
  type LibraryRow,
} from "../lib/data";
import { journalCover, type JournalKind } from "../lib/journalPrefs";
import { withCardDefaults } from "../lib/profileCard";
import type { Profile as ProfileType, Series } from "../types";
import EditProfileModal from "./EditProfileModal";
import FavoriteTv from "./FavoriteTv";
import { Icon } from "./Icons";
import Modal from "./Modal";
import ProfileCardView from "./ProfileCard";

export default function Profile({
  userId,
  isSelf,
  onOpenSeries,
  onOpenProfile,
  onOpenJournal,
  onOpenTitle,
}: {
  userId: string;
  isSelf: boolean;
  onOpenSeries: (seriesId: string) => void;
  onOpenProfile: (userId?: string) => void;
  onOpenJournal: (kind: JournalKind, owner?: ProfileType) => void;
  onOpenTitle: (titleId: string) => void;
}) {
  const { profile: me, refreshProfile } = useAuth();
  const [target, setTarget] = useState<ProfileType | null>(null);
  const [stats, setStats] = useState({ seriesCount: 0, readCount: 0 });
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [favoriteSeries, setFavoriteSeries] = useState<FavoriteSeriesRow[]>([]);
  const [editing, setEditing] = useState(false);
  const [addingFavoriteSeries, setAddingFavoriteSeries] = useState(false);
  const [followerList, setFollowerList] = useState<ProfileType[] | null>(null);
  const [followingList, setFollowingList] = useState<ProfileType[] | null>(null);

  async function reload() {
    // Always fetched fresh (even for your own profile) rather than reusing
    // `me` from useAuth — `me` can be a stale closure right after a save
    // (refreshProfile() updates auth state on its own render cycle, which
    // hasn't happened yet when reload() runs immediately afterward).
    const [p, s, followers, following] = await Promise.all([
      getProfile(userId),
      profileStats(userId),
      fetchFollowers(userId),
      fetchFollowing(userId),
    ]);
    setTarget(p);
    setStats(s);
    setFollowerCount(followers.length);
    setFollowingCount(following.length);
    if (!isSelf && me) setIsFollowing(followers.some((f) => f.follower_id === me.id));

    // Fetched separately so a failure here (e.g. migration 0003/0010 not
    // yet applied) can't leave the rest of the profile stuck on "Loading…".
    try {
      setFavoriteSeries(await fetchFavoriteSeries(userId));
    } catch {
      setFavoriteSeries([]);
    }
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, isSelf, me?.id]);

  async function toggleFollow() {
    if (!me) return;
    if (isFollowing) {
      setIsFollowing(false);
      setFollowerCount((c) => c - 1);
      await unfollow(me.id, userId);
    } else {
      setIsFollowing(true);
      setFollowerCount((c) => c + 1);
      await follow(me.id, userId);
    }
  }

  async function handleRemoveFavoriteSeries(id: string) {
    setFavoriteSeries((prev) => prev.filter((f) => f.id !== id));
    await removeFavoriteSeries(id);
    setFavoriteSeries(await fetchFavoriteSeries(userId));
  }

  async function openFollowers() {
    setFollowerList(null);
    setFollowingList(null);
    setFollowerList(await fetchFollowerProfiles(userId));
  }

  async function openFollowing() {
    setFollowerList(null);
    setFollowingList(null);
    setFollowingList(await fetchFollowingProfiles(userId));
  }

  function goToProfile(id: string) {
    setFollowerList(null);
    setFollowingList(null);
    onOpenProfile(id);
  }

  if (!target) return <div className="empty">Loading…</div>;

  const card = withCardDefaults(target.card);

  // Yours are always listed; other people's only if they're shared.
  const journals = (
    [
      { kind: "comics", label: target.card?.journalNames?.comics?.trim() || "Comic Journal", shared: target.comic_journal_public },
      { kind: "tv", label: target.card?.journalNames?.tv?.trim() || "TV Journal", shared: target.tv_journal_public },
    ] as const
  ).filter((journal) => isSelf || journal.shared === true);

  return (
    <div>
      {card.enabled ? (
        <div style={{ marginBottom: 14 }}>
          <ProfileCardView profile={target} card={card} />
        </div>
      ) : (
      <div className="profile-header">
        <div className="profile-banner">
          {target.banner_url ? (
            <img src={target.banner_url} alt="" />
          ) : (
            <div className="profile-banner-placeholder" />
          )}
        </div>
        <div className="profile-avatar-wrap">
          {target.avatar_url ? (
            <img className="avatar profile-avatar" src={target.avatar_url} alt="" />
          ) : (
            <div className="avatar profile-avatar">{target.username.slice(0, 2).toUpperCase()}</div>
          )}
        </div>
        <div className="profile-identity">
          <h2>{target.nickname.trim() || target.username}</h2>
          <div className="sub">@{target.username}</div>
          {target.fandoms.trim() && <div className="profile-fandoms">fandoms : {target.fandoms}</div>}
          {target.bio && <div className="sub" style={{ marginTop: 5 }}>{target.bio}</div>}
        </div>
      </div>
      )}

      <div
        className="card"
        style={
          card.enabled
            ? { background: card.cardColor, border: `1px solid ${card.borderColor}`, color: card.textColor }
            : undefined
        }
      >
        <div className="stats-row" style={{ justifyContent: "center" }}>
          <div className="stat">
            <b style={card.enabled ? { color: card.textColor } : undefined}>{stats.seriesCount}</b>
            <span style={card.enabled ? { color: card.textColor } : undefined}>Series</span>
          </div>
          <div className="stat">
            <b style={card.enabled ? { color: card.textColor } : undefined}>{stats.readCount}</b>
            <span style={card.enabled ? { color: card.textColor } : undefined}>Read</span>
          </div>
          <div className="stat" style={{ cursor: "pointer" }} onClick={openFollowers}>
            <b style={card.enabled ? { color: card.textColor } : undefined}>{followerCount}</b>
            <span style={card.enabled ? { color: card.textColor } : undefined}>Followers</span>
          </div>
          <div className="stat" style={{ cursor: "pointer" }} onClick={openFollowing}>
            <b style={card.enabled ? { color: card.textColor } : undefined}>{followingCount}</b>
            <span style={card.enabled ? { color: card.textColor } : undefined}>Following</span>
          </div>
        </div>

        {isSelf ? (
          <button className="btn-primary" style={{ display: "block", margin: "0 auto", padding: "9px 20px", fontSize: 13 }} onClick={() => setEditing(true)}>
            Edit profile
          </button>
        ) : (
          // The same look on every card, whatever colors its owner picked.
          <button className="follow-button" onClick={toggleFollow}>
            {isFollowing ? "Following" : "Follow"}
          </button>
        )}
      </div>

      {journals.length > 0 && (
        <>
          <div className="section-title">Journals</div>
          <div className="cover-grid">
            {journals.map(({ kind, label, shared }) => {
              const cover = journalCover(target, kind, isSelf);
              return (
                <div className="cover-tile journal-tile" key={kind} onClick={() => onOpenJournal(kind, isSelf ? undefined : target)}>
                  {cover ? (
                    <img className="cover" src={cover} alt="" />
                  ) : (
                    <div className="cover">
                      <Icon name={kind === "tv" ? "tv" : "sparkle"} size={18} />
                    </div>
                  )}
                  <h3>{label}</h3>
                  {isSelf && shared !== undefined && (
                    <div className="tile-meta">
                      <span>{shared ? "on your profile" : "private"}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <FavoriteTv profile={target} isSelf={isSelf} onChange={setTarget} onOpenTitle={onOpenTitle} />

      <div className="section-title">{isSelf ? "Your favorite comics" : "Favorite comics"}</div>
      {favoriteSeries.length === 0 && !isSelf && <div className="empty">No favorite comics yet.</div>}
      {favoriteSeries.length === 0 && isSelf && (
        <div className="empty">
          Nothing here yet.
          <br />
          Add a comic from your catalog.
        </div>
      )}
      {(favoriteSeries.length > 0 || isSelf) && (
        <div className="cover-grid">
          {favoriteSeries.slice(0, MAX_FAVORITE_SERIES).map((fav) => (
            <div
              className="cover-tile favorite-tile"
              key={fav.id}
              onClick={() => onOpenSeries(fav.series_id)}
            >
              {isSelf && (
                <button
                  className="favorite-tile-remove"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveFavoriteSeries(fav.id);
                  }}
                  aria-label={`Remove ${fav.series.title} from favorites`}
                >
                  <Icon name="close" size={11} />
                </button>
              )}
              {fav.series.cover_url ? (
                <img className="cover" src={fav.series.cover_url} alt="" loading="lazy" />
              ) : (
                <div className="cover">{fav.series.title.slice(0, 2).toUpperCase()}</div>
              )}
              <h3>{fav.series.title}</h3>
            </div>
          ))}
          {isSelf && favoriteSeries.length < MAX_FAVORITE_SERIES && (
            <div className="cover-tile favorite-add-tile" onClick={() => setAddingFavoriteSeries(true)}>
              <div className="cover">
                <Icon name="plus" size={18} />
              </div>
              <h3>Add</h3>
            </div>
          )}
        </div>
      )}

      {editing && (
        <EditProfileModal
          initial={target}
          onClose={() => setEditing(false)}
          onSaved={async (patch) => {
            await updateProfile(userId, patch);
            await refreshProfile();
            setEditing(false);
            reload();
          }}
        />
      )}

      {followerList !== null && (
        <Modal title="Followers" onClose={() => setFollowerList(null)}>
          {followerList.length === 0 && <div className="empty">No followers yet.</div>}
          {followerList.map((p) => (
            <div className="user-row" key={p.id} onClick={() => goToProfile(p.id)}>
              {p.avatar_url ? (
                <img className="avatar" src={p.avatar_url} alt="" loading="lazy" />
              ) : (
                <div className="avatar">{p.username.slice(0, 2).toUpperCase()}</div>
              )}
              <div className="name">{p.nickname.trim() || p.username}</div>
              <span className="sub">@{p.username}</span>
            </div>
          ))}
        </Modal>
      )}

      {followingList !== null && (
        <Modal title="Following" onClose={() => setFollowingList(null)}>
          {followingList.length === 0 && <div className="empty">Not following anyone yet.</div>}
          {followingList.map((p) => (
            <div className="user-row" key={p.id} onClick={() => goToProfile(p.id)}>
              {p.avatar_url ? (
                <img className="avatar" src={p.avatar_url} alt="" loading="lazy" />
              ) : (
                <div className="avatar">{p.username.slice(0, 2).toUpperCase()}</div>
              )}
              <div className="name">{p.nickname.trim() || p.username}</div>
              <span className="sub">@{p.username}</span>
            </div>
          ))}
        </Modal>
      )}

      {addingFavoriteSeries && me && (
        <AddFavoriteSeriesModal
          existingIds={new Set(favoriteSeries.map((f) => f.series_id))}
          onClose={() => setAddingFavoriteSeries(false)}
          onAdded={(fav) => {
            setFavoriteSeries((prev) => [...prev, fav]);
            setAddingFavoriteSeries(false);
          }}
        />
      )}
    </div>
  );
}

function AddFavoriteSeriesModal({
  existingIds,
  onClose,
  onAdded,
}: {
  existingIds: Set<string>;
  onClose: () => void;
  onAdded: (fav: FavoriteSeriesRow) => void;
}) {
  const { profile } = useAuth();
  const [query, setQuery] = useState("");
  const [library, setLibrary] = useState<LibraryRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    fetchLibrary(profile.id).then(setLibrary);
  }, [profile]);

  // Favorites are meant to spotlight comics you've actually added, not the
  // whole shared catalog — so this only searches your own library.
  const q = query.trim().toLowerCase();
  const availableResults = (library ?? [])
    .map((row) => row.series)
    .filter((s) => !existingIds.has(s.id))
    .filter((s) => !q || s.title.toLowerCase().includes(q) || s.publisher.toLowerCase().includes(q));

  async function handleAdd(series: Series) {
    if (!profile || busy) return;
    setBusy(true);
    setError(null);
    try {
      const fav = await addFavoriteSeries(profile.id, series.id);
      onAdded(fav);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't add that comic.");
      setBusy(false);
    }
  }

  return (
    <Modal title="Add a favorite comic" onClose={onClose}>
      <label className="field">
        <span>Search from your added comics</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Saga, Batman, Monstress…"
          autoFocus
        />
      </label>
      {availableResults.length > 0 && (
        <div className="card" style={{ marginTop: -6 }}>
          {availableResults.slice(0, 8).map((s) => (
            <div className="user-row" key={s.id} onClick={() => handleAdd(s)}>
              {s.cover_url ? (
                <img className="cover" style={{ width: 40, height: 56 }} src={s.cover_url} alt="" loading="lazy" />
              ) : (
                <div className="cover" style={{ width: 40, height: 56 }}>
                  {s.title.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="name">{s.title}</div>
              <span className="sub">{s.publisher || "—"}</span>
            </div>
          ))}
        </div>
      )}
      {library !== null && availableResults.length === 0 && (
        <div className="empty">
          {q ? "No matches in your added comics." : "Add some comics to your library first — favorites are pulled from there."}
        </div>
      )}
      {error && <div className="auth-error">{error}</div>}
      <div className="modal-actions">
        <button className="btn-secondary" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}
