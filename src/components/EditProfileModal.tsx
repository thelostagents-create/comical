import { useState } from "react";
import { containsBlockedLanguage } from "../lib/contentFilter";
import { DEFAULT_CARD, withCardDefaults } from "../lib/profileCard";
import type { Profile, ProfileCard as ProfileCardData } from "../types";
import ImageField from "./ImageField";
import Modal from "./Modal";
import ProfileCard from "./ProfileCard";
import ThemeSlots from "./ThemeSlots";

export type ProfilePatch = Pick<Profile, "bio" | "avatar_url" | "banner_url" | "fandoms" | "nickname"> & {
  card: ProfileCardData;
  comic_journal_public?: boolean;
  tv_journal_public?: boolean;
};

function HexField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="field" style={{ flex: 1, minWidth: 0 }}>
      <span>{label}</span>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          type="color"
          aria-label={`${label} color`}
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"}
          onChange={(e) => onChange(e.target.value)}
          style={{ width: 42, height: 42, flex: "0 0 auto", padding: 4 }}
        />
        <input aria-label={`${label} hex code`} value={value} placeholder="#aabbcc" onChange={(e) => onChange(e.target.value)} style={{ minWidth: 0 }} />
      </div>
    </div>
  );
}

function BoxEditor({
  headerValue,
  onHeader,
  bodyValue,
  onBody,
}: {
  headerValue: string;
  onHeader: (v: string) => void;
  bodyValue: string;
  onBody: (v: string) => void;
}) {
  return (
    <div className="field">
      <input value={headerValue} onChange={(e) => onHeader(e.target.value)} placeholder="Box header" style={{ fontWeight: 700, marginBottom: 6 }} maxLength={30} />
      <textarea rows={2} value={bodyValue} onChange={(e) => onBody(e.target.value)} maxLength={200} />
    </div>
  );
}

export default function EditProfileModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: Profile;
  onClose: () => void;
  onSaved: (patch: ProfilePatch) => Promise<void>;
}) {
  const [bannerUrl, setBannerUrl] = useState(initial.banner_url ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initial.avatar_url ?? "");
  const [nickname, setNickname] = useState(initial.nickname);
  const [fandoms, setFandoms] = useState(initial.fandoms);
  const [bio, setBio] = useState(initial.bio);
  const [card, setCard] = useState<ProfileCardData>(withCardDefaults(initial.card));
  const [comicShared, setComicShared] = useState(initial.comic_journal_public ?? true);
  const [tvShared, setTvShared] = useState(initial.tv_journal_public ?? true);
  // The switches need 0019_public_journals.sql.
  const canShare = initial.comic_journal_public !== undefined;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const details = {
    bio: bio.trim(),
    avatar_url: avatarUrl.trim() || null,
    banner_url: bannerUrl.trim() || null,
    fandoms: fandoms.trim(),
    nickname: nickname.trim(),
  };

  function patch(p: Partial<ProfileCardData>) {
    setCard((prev) => ({ ...prev, ...p }));
    setError(null);
  }

  async function handleSave() {
    const textFields = [
      nickname, fandoms, bio,
      card.title, card.blurb,
      card.box3Title, card.box3Body,
      card.journalNames?.comics ?? "", card.journalNames?.tv ?? "",
    ];
    if (textFields.some((t) => containsBlockedLanguage(t))) {
      setError("That contains language that's not allowed here.");
      return;
    }
    setBusy(true);
    try {
      await onSaved({
        ...details,
        card,
        ...(canShare && { comic_journal_public: comicShared, tv_journal_public: tvShared }),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save your profile.");
      setBusy(false);
    }
  }

  return (
    <Modal title="Edit profile" onClose={onClose}>
      <div className="tabs-inline" role="group" aria-label="Profile style" style={{ marginBottom: 0, flexShrink: 0 }}>
        <button className={card.enabled ? "" : "active"} aria-pressed={!card.enabled} style={{ flex: 1 }} onClick={() => patch({ enabled: false })}>
          Standard
        </button>
        <button className={card.enabled ? "active" : ""} aria-pressed={card.enabled} style={{ flex: 1 }} onClick={() => patch({ enabled: true })}>
          Custom
        </button>
      </div>

      {card.enabled && (
        <div style={{ width: "100%", maxWidth: 340, margin: "4px auto" }}>
          <ProfileCard profile={{ ...initial, ...details }} card={card} />
          <button className="btn-secondary" style={{ display: "block", margin: "12px auto 0" }} onClick={() => patch({ ...DEFAULT_CARD, enabled: true })}>
            Reset to original
          </button>
        </div>
      )}

      <ImageField label="Avatar photo" value={avatarUrl} onChange={setAvatarUrl} folder="avatars" />
      <ImageField label="Banner image" value={bannerUrl} onChange={setBannerUrl} folder="profile-banners" />
      <label className="field">
        <span>Nickname (shown instead of your username)</span>
        <input
          value={nickname}
          onChange={(e) => { setNickname(e.target.value); setError(null); }}
          placeholder={initial.username}
          maxLength={40}
        />
      </label>
      {!card.enabled && (
        <label className="field">
          <span>Fandoms (comma-separated)</span>
          <input
            value={fandoms}
            onChange={(e) => { setFandoms(e.target.value); setError(null); }}
            placeholder="marvel, owl house, dc"
            maxLength={140}
          />
        </label>
      )}
      {!card.enabled && (
        <label className="field">
          <span>Bio</span>
          <textarea value={bio} onChange={(e) => { setBio(e.target.value); setError(null); }} maxLength={280} />
        </label>
      )}

      {card.enabled && (
        <>
          <label className="field">
            <span>Title (shown in the header bar)</span>
            <input value={card.title} onChange={(e) => patch({ title: e.target.value })} placeholder={`${nickname.trim() || initial.username}'s profile`} maxLength={40} />
          </label>
          <label className="field">
            <span>Status line (shown under your picture and banner)</span>
            <input value={card.blurb} onChange={(e) => patch({ blurb: e.target.value })} placeholder="e.g. reading comics :D" maxLength={60} />
          </label>

          <div className="section-title" style={{ marginTop: 6 }}>Colors</div>
          <div style={{ display: "flex", gap: 10 }}>
            <HexField label="Background" value={card.bgColor} onChange={(v) => patch({ bgColor: v })} />
            <HexField label="Box" value={card.cardColor} onChange={(v) => patch({ cardColor: v })} />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <HexField label="Accent" value={card.accentColor} onChange={(v) => patch({ accentColor: v })} />
            <HexField label="Text" value={card.textColor} onChange={(v) => patch({ textColor: v })} />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <HexField label="Border" value={card.borderColor} onChange={(v) => patch({ borderColor: v })} />
            <HexField label="Top text" value={card.titleColor ?? card.cardColor} onChange={(v) => patch({ titleColor: v })} />
          </div>

          <div className="section-title" style={{ marginTop: 10 }}>Box (rename the header)</div>
          <BoxEditor headerValue={card.box3Title} onHeader={(v) => patch({ box3Title: v })} bodyValue={card.box3Body} onBody={(v) => patch({ box3Body: v })} />

          <ThemeSlots card={card} onChange={patch} />
        </>
      )}

      <div className="section-title" style={{ marginTop: 6 }}>Journals on your profile</div>
      {(
        [
          ["comics", "Comic journal name", "Comic Journal", "Show my comic journal", comicShared, setComicShared],
          ["tv", "TV journal name", "TV Journal", "Show my TV journal", tvShared, setTvShared],
        ] as const
      ).map(([kind, nameLabel, usual, showLabel, shared, setShared]) => (
        <div key={kind} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <label className="field">
            <span>{nameLabel}</span>
            <input
              value={card.journalNames?.[kind] ?? ""}
              onChange={(e) => patch({ journalNames: { ...card.journalNames, [kind]: e.target.value } })}
              placeholder={usual}
              maxLength={30}
            />
          </label>
          {canShare && (
            <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}>
              <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} style={{ width: 18, height: 18, accentColor: "var(--accent)" }} />
              {showLabel}
            </label>
          )}
        </div>
      ))}

      {error && <div className="auth-error">{error}</div>}
      <div className="modal-actions">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" disabled={busy} onClick={handleSave}>Save</button>
      </div>
    </Modal>
  );
}
