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
    <div style={{ background: card.cardColor, border: `1px solid ${card.borderColor}`, borderRadius: 12, padding: "9px 11px" }}>
      <div style={{ color: card.accentColor, fontWeight: 700, fontSize: 11, textTransform: "uppercase", letterSpacing: ".06em" }}>
        {title || "—"}
      </div>
      <div style={{ color: card.textColor, fontSize: 13, marginTop: 4, lineHeight: 1.4, whiteSpace: "pre-wrap" }}>
        {body || <span style={{ opacity: 0.45 }}>{empty}</span>}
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
    <div
      style={{
        background: card.bgColor,
        borderRadius: 20,
        padding: 14,
        color: card.textColor,
        maxWidth: 340,
        margin: "0 auto",
        boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
        border: `1px solid ${card.borderColor}`,
      }}
    >
      <div
        style={{
          background: card.accentColor,
          color: card.bgColor,
          borderRadius: 10,
          padding: "7px 12px",
          fontWeight: 700,
          fontSize: 14,
          marginBottom: 8,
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
            borderRadius: 10,
            padding: "6px 11px",
            marginBottom: 8,
            fontWeight: 600,
            fontSize: 12,
          }}
        >
          {card.blurb}
        </div>
      )}

      <div style={{ height: 96, borderRadius: 14, overflow: "hidden", background: card.cardColor }}>
        {profile.banner_url && (
          <img src={profile.banner_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        )}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 10, alignItems: "flex-start" }}>
        <div style={{ flex: "0 0 auto", textAlign: "center" }}>
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt=""
              style={{ width: 56, height: 56, borderRadius: 14, objectFit: "cover", border: `2px solid ${card.accentColor}` }}
            />
          ) : (
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 14,
                border: `2px solid ${card.accentColor}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              {profile.username.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div style={{ fontWeight: 700, marginTop: 5, color: card.nameColor, fontSize: 12 }}>@{profile.username}</div>
        </div>
        <div style={{ flex: 1, minWidth: 0, fontSize: 12.5, lineHeight: 1.45, whiteSpace: "pre-wrap", paddingTop: 2 }}>
          {profile.bio || <span style={{ opacity: 0.45 }}>no bio yet</span>}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, marginTop: 10 }}>
        <Box title={card.box1Title} body={card.box1Body} card={card} empty="add your likes" />
        <Box title={card.box2Title} body={card.box2Body} card={card} empty="add your dislikes" />
      </div>
      <div style={{ marginTop: 7 }}>
        <Box title={card.box3Title} body={card.box3Body} card={card} empty="…" />
      </div>

      {card.gallery.some(Boolean) && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginTop: 10 }}>
          {card.gallery.filter(Boolean).slice(0, 3).map((src, i) => (
            <img
              key={i}
              src={src}
              alt=""
              style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 10, border: `1px solid ${card.borderColor}` }}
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
            borderRadius: 12,
            padding: "7px 10px",
            color: card.textColor,
            textAlign: "left",
            cursor: "pointer",
          }}
        >
          <span style={{ width: 26, height: 36, borderRadius: 6, overflow: "hidden", flex: "0 0 auto", background: card.bgColor }}>
            {repSeries.cover_url && (
              <img src={repSeries.cover_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            )}
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ fontSize: 10, opacity: 0.65, display: "block" }}>repping</span>
            <b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block", fontSize: 13 }}>{repSeries.title}</b>
          </span>
          <span style={{ color: card.accentColor, fontWeight: 700, fontSize: 12 }}>View →</span>
        </button>
      )}
    </div>
  );
}
