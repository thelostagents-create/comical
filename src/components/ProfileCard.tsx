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

      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <div style={{ flex: "0 0 44%", maxWidth: 150, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt=""
              style={{ width: 108, height: 108, borderRadius: 20, objectFit: "cover", border: `2px solid ${card.accentColor}` }}
            />
          ) : (
            <div
              style={{
                width: 108,
                height: 108,
                borderRadius: 20,
                border: `2px solid ${card.accentColor}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: 24,
              }}
            >
              {profile.username.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div
            style={{
              maxWidth: "100%",
              fontWeight: 700,
              color: card.nameColor,
              // Sized to roughly fill the column on one line, whatever the length.
              fontSize: Math.min(19, Math.max(11, Math.floor(210 / (profile.username.length + 1)))),
              lineHeight: "20px",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            @{profile.username}
          </div>
        </div>
        <div style={{ position: "relative", flex: 1, minWidth: 0, height: 128, borderRadius: 14, overflow: "hidden", background: card.cardColor }}>
          {profile.banner_url && (
            <img src={profile.banner_url} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          )}
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <Box title={card.box3Title} body={card.box3Body} card={card} empty="…" />
      </div>
    </div>
  );
}
