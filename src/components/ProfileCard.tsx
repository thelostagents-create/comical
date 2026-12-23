import type { Profile, ProfileCard as ProfileCardData, Series } from "../types";

/** A bordered box with a custom, user-renamed heading. */
function Box({
  title,
  body,
  card,
  empty,
}: {
  title: string;
  body: string;
  card: ProfileCardData;
  empty: string;
}) {
  return (
    <div style={{ background: card.cardColor, border: `1px solid ${card.borderColor}`, borderRadius: 8, padding: "8px 10px" }}>
      <div style={{ color: card.accentColor, fontWeight: 800, fontSize: 12, textTransform: "uppercase", letterSpacing: ".04em" }}>
        {title || "—"}
      </div>
      <div style={{ color: card.textColor, fontSize: 13, marginTop: 3, whiteSpace: "pre-wrap" }}>
        {body || <span style={{ opacity: 0.5 }}>{empty}</span>}
      </div>
    </div>
  );
}

/**
 * Renders a user's hypercustomizable profile card. Colors are fixed hex
 * values the owner picked, not the viewer's own theme — same spirit as the
 * rest of the card: it's their design choice, shown the same way to everyone.
 */
export default function ProfileCard({
  profile,
  card,
  repSeries,
  onOpenSeries,
}: {
  profile: Profile;
  card: ProfileCardData;
  repSeries: Series | null;
  onOpenSeries: (seriesId: string) => void;
}) {
  const name = profile.nickname.trim() || profile.username;

  return (
    <div style={{ background: card.bgColor, borderRadius: 16, padding: 12, color: card.textColor }}>
      <div
        style={{
          background: card.accentColor,
          color: card.bgColor,
          borderRadius: 8,
          padding: "6px 12px",
          fontWeight: 800,
          marginBottom: 10,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {card.title || `${name}'s profile`}
      </div>

      {card.blurb && (
        <div
          style={{
            background: card.cardColor,
            border: `1px solid ${card.borderColor}`,
            borderRadius: 8,
            padding: "6px 10px",
            marginBottom: 10,
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          {card.blurb}
        </div>
      )}

      <div style={{ height: 120, borderRadius: 10, overflow: "hidden", background: card.cardColor }}>
        {profile.banner_url && (
          <img src={profile.banner_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        )}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
        <div style={{ flex: "0 0 auto", textAlign: "center" }}>
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt=""
              style={{ width: 72, height: 72, borderRadius: 10, objectFit: "cover", border: `2px solid ${card.accentColor}` }}
            />
          ) : (
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 10,
                border: `2px solid ${card.accentColor}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
              }}
            >
              {profile.username.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div style={{ fontWeight: 800, marginTop: 6, color: card.nameColor }}>@{profile.username}</div>
        </div>
        <div style={{ flex: 1, minWidth: 0, fontSize: 13, whiteSpace: "pre-wrap" }}>
          {profile.bio || <span style={{ opacity: 0.5 }}>no bio yet</span>}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
        <Box title={card.box1Title} body={card.box1Body} card={card} empty="add your likes" />
        <Box title={card.box2Title} body={card.box2Body} card={card} empty="add your dislikes" />
      </div>
      <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
        <Box title={card.box3Title} body={card.box3Body} card={card} empty="…" />
        <Box title={card.box4Title} body={card.box4Body} card={card} empty="…" />
      </div>

      {card.gallery.some(Boolean) && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginTop: 10 }}>
          {card.gallery.filter(Boolean).slice(0, 3).map((src, i) => (
            <img
              key={i}
              src={src}
              alt=""
              style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 8, border: `1px solid ${card.borderColor}` }}
            />
          ))}
        </div>
      )}

      {repSeries && (
        <button
          onClick={() => onOpenSeries(repSeries.id)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            width: "100%",
            marginTop: 10,
            background: card.cardColor,
            border: `1px solid ${card.borderColor}`,
            borderRadius: 8,
            padding: "8px 10px",
            color: card.textColor,
            textAlign: "left",
            cursor: "pointer",
          }}
        >
          <span style={{ width: 30, height: 42, borderRadius: 6, overflow: "hidden", flex: "0 0 auto", background: card.bgColor }}>
            {repSeries.cover_url && (
              <img src={repSeries.cover_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            )}
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ fontSize: 11, opacity: 0.7, display: "block" }}>repping</span>
            <b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>{repSeries.title}</b>
          </span>
          <span style={{ color: card.accentColor, fontWeight: 700, fontSize: 13 }}>View →</span>
        </button>
      )}
    </div>
  );
}
