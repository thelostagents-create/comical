import type { ProfileCard, ThemeColors } from "../types";

const SLOTS = 3;

const colorsOf = (card: ThemeColors): ThemeColors => ({
  bgColor: card.bgColor,
  cardColor: card.cardColor,
  accentColor: card.accentColor,
  textColor: card.textColor,
  borderColor: card.borderColor,
  titleColor: card.titleColor,
});

// Three places to keep a set of card colors and switch back to it later.
export default function ThemeSlots({
  card,
  onChange,
}: {
  card: ProfileCard;
  onChange: (patch: Partial<ProfileCard>) => void;
}) {
  const slots = Array.from({ length: SLOTS }, (_, i) => card.savedThemes?.[i] ?? null);

  function save(index: number) {
    if (slots[index] && !window.confirm(`Replace the theme in slot ${index + 1}?`)) return;
    onChange({ savedThemes: slots.map((slot, i) => (i === index ? colorsOf(card) : slot)) });
  }

  return (
    <>
      <div className="section-title" style={{ marginTop: 10 }}>Saved themes</div>
      <div style={{ display: "flex", gap: 10 }}>
        {slots.map((theme, i) => (
          <div key={i} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
            {theme ? (
              <button
                className="theme-slot"
                style={{ background: theme.bgColor, borderColor: theme.borderColor }}
                onClick={() => onChange(colorsOf(theme))}
                aria-label={`Use theme ${i + 1}`}
              >
                <span style={{ background: theme.cardColor, borderColor: theme.borderColor, color: theme.textColor }}>
                  Aa
                  <i style={{ background: theme.accentColor }} />
                </span>
              </button>
            ) : (
              <div className="theme-slot empty-slot">Slot {i + 1}</div>
            )}
            <button className="btn-secondary" style={{ padding: "8px 4px", fontSize: 12, textAlign: "center", justifyContent: "center" }} onClick={() => save(i)} aria-label={`Save to slot ${i + 1}`}>
              Save here
            </button>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 6 }}>
        Tap a theme to use it. Press Save below to keep your changes.
      </div>
    </>
  );
}
