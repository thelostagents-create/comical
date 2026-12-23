import { useEffect, useState } from "react";
import { containsBlockedLanguage } from "../lib/contentFilter";
import { fetchLibrary, type LibraryRow } from "../lib/data";
import { withCardDefaults } from "../lib/profileCard";
import type { Profile, ProfileCard as ProfileCardData, Series } from "../types";
import ImageField from "./ImageField";
import Modal from "./Modal";
import ProfileCard from "./ProfileCard";

function HexField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div className="sub" style={{ marginBottom: 4 }}>{label}</div>
      <div style={{ display: "flex", gap: 6 }}>
        <input type="color" value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} style={{ width: 36, padding: 2 }} />
        <input value={value} placeholder="#aabbcc" onChange={(e) => onChange(e.target.value)} />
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

export default function ProfileCardEditor({
  profile,
  onClose,
  onSaved,
}: {
  profile: Profile;
  onClose: () => void;
  onSaved: (card: ProfileCardData) => void;
}) {
  const [card, setCard] = useState<ProfileCardData>(withCardDefaults(profile.card));
  const [library, setLibrary] = useState<LibraryRow[] | null>(null);
  const [repQuery, setRepQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLibrary(profile.id).then(setLibrary);
  }, [profile.id]);

  function patch(p: Partial<ProfileCardData>) {
    setCard((prev) => ({ ...prev, ...p }));
    setError(null);
  }

  function setGalleryAt(i: number, url: string) {
    const g = [...card.gallery];
    while (g.length < 3) g.push("");
    g[i] = url;
    patch({ gallery: g.slice(0, 3) });
  }

  const repSeries: Series | null = library?.find((r) => r.series_id === card.repSeriesId)?.series ?? null;
  const q = repQuery.trim().toLowerCase();
  const repResults = (library ?? [])
    .map((r) => r.series)
    .filter((s) => !q || s.title.toLowerCase().includes(q));

  function handleSave() {
    const textFields = [
      card.title, card.blurb,
      card.box1Title, card.box1Body,
      card.box2Title, card.box2Body,
      card.box3Title, card.box3Body,
      card.box4Title, card.box4Body,
    ];
    if (textFields.some((t) => containsBlockedLanguage(t))) {
      setError("That contains language that's not allowed here.");
      return;
    }
    onSaved(card);
  }

  return (
    <Modal title="Customize profile card" onClose={onClose}>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
        <input
          type="checkbox"
          checked={card.enabled}
          onChange={(e) => patch({ enabled: e.target.checked })}
          style={{ width: "auto", flex: "0 0 auto", padding: 0 }}
        />
        <span>Show this custom card instead of the standard profile header</span>
      </label>

      <div style={{ margin: "10px 0" }}>
        <ProfileCard profile={profile} card={card} repSeries={repSeries} onOpenSeries={() => {}} />
      </div>

      <label className="field">
        <span>Title (shown in the header bar)</span>
        <input value={card.title} onChange={(e) => patch({ title: e.target.value })} placeholder={`${profile.nickname.trim() || profile.username}'s profile`} maxLength={40} />
      </label>
      <label className="field">
        <span>Status line (shown under the header)</span>
        <input value={card.blurb} onChange={(e) => patch({ blurb: e.target.value })} placeholder="e.g. reading comics :D" maxLength={60} />
      </label>

      <div className="section-title" style={{ marginTop: 6 }}>Colors</div>
      <div style={{ display: "flex", gap: 10 }}>
        <HexField label="Background" value={card.bgColor} onChange={(v) => patch({ bgColor: v })} />
        <HexField label="Box" value={card.cardColor} onChange={(v) => patch({ cardColor: v })} />
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <HexField label="Accent" value={card.accentColor} onChange={(v) => patch({ accentColor: v })} />
        <HexField label="Text" value={card.textColor} onChange={(v) => patch({ textColor: v })} />
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <HexField label="Name" value={card.nameColor} onChange={(v) => patch({ nameColor: v })} />
        <HexField label="Border" value={card.borderColor} onChange={(v) => patch({ borderColor: v })} />
      </div>

      <div className="section-title" style={{ marginTop: 10 }}>Boxes (rename any header)</div>
      <BoxEditor headerValue={card.box1Title} onHeader={(v) => patch({ box1Title: v })} bodyValue={card.box1Body} onBody={(v) => patch({ box1Body: v })} />
      <BoxEditor headerValue={card.box2Title} onHeader={(v) => patch({ box2Title: v })} bodyValue={card.box2Body} onBody={(v) => patch({ box2Body: v })} />
      <BoxEditor headerValue={card.box3Title} onHeader={(v) => patch({ box3Title: v })} bodyValue={card.box3Body} onBody={(v) => patch({ box3Body: v })} />
      <BoxEditor headerValue={card.box4Title} onHeader={(v) => patch({ box4Title: v })} bodyValue={card.box4Body} onBody={(v) => patch({ box4Body: v })} />

      <div className="section-title" style={{ marginTop: 10 }}>Gallery (up to 3 images)</div>
      {[0, 1, 2].map((i) => (
        <ImageField key={i} label={`Image ${i + 1}`} value={card.gallery[i] ?? ""} onChange={(v) => setGalleryAt(i, v)} folder="profile-card" />
      ))}

      <div className="section-title" style={{ marginTop: 10 }}>Repping (feature a series from your library)</div>
      <label className="field">
        <span>Search your library</span>
        <input value={repQuery} onChange={(e) => setRepQuery(e.target.value)} placeholder="Saga, Batman, Monstress…" />
      </label>
      {card.repSeriesId && (
        <button className="btn-secondary" style={{ marginBottom: 8 }} onClick={() => patch({ repSeriesId: null })}>
          Clear ({repSeries?.title ?? "selected"})
        </button>
      )}
      {library !== null && repResults.length > 0 && (
        <div className="card" style={{ marginTop: -6 }}>
          {repResults.slice(0, 6).map((s) => (
            <div className="user-row" key={s.id} onClick={() => patch({ repSeriesId: s.id })}>
              {s.cover_url ? (
                <img className="cover" style={{ width: 40, height: 56 }} src={s.cover_url} alt="" loading="lazy" />
              ) : (
                <div className="cover" style={{ width: 40, height: 56 }}>{s.title.slice(0, 2).toUpperCase()}</div>
              )}
              <div className="name">{s.title}</div>
              {s.id === card.repSeriesId && <span className="sub">selected</span>}
            </div>
          ))}
        </div>
      )}
      {library !== null && library.length === 0 && (
        <div className="empty">Add a comic to your library first to rep it here.</div>
      )}

      {error && <div className="auth-error">{error}</div>}
      <div className="modal-actions">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" onClick={handleSave}>Save</button>
      </div>
    </Modal>
  );
}
