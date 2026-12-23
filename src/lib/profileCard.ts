import type { ProfileCard } from "../types";

// Starts out matching the site's own beige/cream light theme rather than
// an unrelated palette, so an untouched card doesn't clash on arrival.
export const DEFAULT_CARD: ProfileCard = {
  enabled: false,
  title: "",
  blurb: "",
  bgColor: "#f7f0e4",
  cardColor: "#fffbf3",
  accentColor: "#b4783f",
  textColor: "#3a2e26",
  nameColor: "#2a1f18",
  borderColor: "#e3d5bb",
  box1Title: "Likes",
  box1Body: "",
  box2Title: "Dislikes",
  box2Body: "",
  box3Title: "Currently reading",
  box3Body: "",
  gallery: [],
};

// The stored value is whatever was last saved, which may predate a field
// added after someone first saved a card — merge over the defaults so a
// missing key never breaks rendering or the editor.
export function withCardDefaults(card: Partial<ProfileCard> | null | undefined): ProfileCard {
  return { ...DEFAULT_CARD, ...(card ?? {}) };
}
