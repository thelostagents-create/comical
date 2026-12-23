import type { Profile, ProfileCard as ProfileCardData } from "../types";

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
    <div style={{ background: card.cardColor, border: `1px solid ${card.borderColor}`, borderRadius: 12, padding: "10px 13px" }}>
      <div style={{ color: card.accentColor, fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: ".06em" }}>
        {title || "—"}
      </div>
      <div style={{ color: card.textColor, fontSize: 13.5, marginTop: 4, lineHeight: 1.45, whiteSpace: "pre-wrap" }}>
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
}: {
  profile: Profile;
  card: ProfileCardData;
}) {
  const name = profile.nickname.trim() || profile.username;

  return (
    <div
      style={{
        background: card.bgColor,
        borderRadius: 20,
        padding: 16,
        color: card.textColor,
        boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
        border: `1px solid ${card.borderColor}`,
      }}
    >
      <div
        style={{
          background: card.accentColor,
          color: card.bgColor,
          borderRadius: 10,
          padding: "8px 14px",
          fontWeight: 700,
          fontSize: 16,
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
            borderRadius: 10,
            padding: "7px 12px",
            marginBottom: 10,
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          {card.blurb}
        </div>
      )}

      <div style={{ height: 140, borderRadius: 14, overflow: "hidden", background: card.cardColor }}>
        {profile.banner_url && (
          <img src={profile.banner_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        )}
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: 12, alignItems: "flex-start" }}>
        <div style={{ flex: "0 0 auto", textAlign: "center" }}>
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt=""
              style={{ width: 72, height: 72, borderRadius: 16, objectFit: "cover", border: `2px solid ${card.accentColor}` }}
            />
          ) : (
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 16,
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
          <div style={{ fontWeight: 700, marginTop: 6, color: card.nameColor, fontSize: 13 }}>@{profile.username}</div>
        </div>
        <div style={{ flex: 1, minWidth: 0, fontSize: 13.5, lineHeight: 1.5, whiteSpace: "pre-wrap", paddingTop: 2 }}>
          {profile.bio || <span style={{ opacity: 0.45 }}>no bio yet</span>}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
        <Box title={card.box1Title} body={card.box1Body} card={card} empty="add your likes" />
        <Box title={card.box2Title} body={card.box2Body} card={card} empty="add your dislikes" />
      </div>
      <div style={{ marginTop: 8 }}>
        <Box title={card.box3Title} body={card.box3Body} card={card} empty="…" />
      </div>

      {card.gallery.some(Boolean) && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 12 }}>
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
    </div>
  );
}
