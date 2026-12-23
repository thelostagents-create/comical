import type { ProfileCard } from "../types";

export const DEFAULT_CARD: ProfileCard = {
  enabled: false,
  title: "",
  blurb: "",
  bgColor: "#231a3d",
  cardColor: "#342a54",
  accentColor: "#b892ff",
  textColor: "#ece6ff",
  nameColor: "#ffffff",
  borderColor: "#b892ff",
  box1Title: "Likes",
  box1Body: "",
  box2Title: "Dislikes",
  box2Body: "",
  box3Title: "Currently reading",
  box3Body: "",
  box4Title: "Looking for",
  box4Body: "",
  gallery: [],
  repSeriesId: null,
};

// The stored value is whatever was last saved, which may predate a field
// added after someone first saved a card — merge over the defaults so a
// missing key never breaks rendering or the editor.
export function withCardDefaults(card: Partial<ProfileCard> | null | undefined): ProfileCard {
  return { ...DEFAULT_CARD, ...(card ?? {}) };
}
