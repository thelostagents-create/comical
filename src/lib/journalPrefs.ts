import type { Profile } from "../types";

// The comic journal and the TV journal each have their own cover.
const KEYS = { comics: "comical:journal-cover", tv: "comical:tv-journal-cover" };
export const COVER_COLUMNS = { comics: "journal_cover_url", tv: "tv_journal_cover_url" } as const;
export type JournalKind = keyof typeof KEYS;

export function getLocalCover(journal: JournalKind): string | null {
  try {
    return localStorage.getItem(KEYS[journal]);
  } catch {
    return null;
  }
}

export function setLocalCover(url: string | null, journal: JournalKind) {
  try {
    if (url) localStorage.setItem(KEYS[journal], url);
    else localStorage.removeItem(KEYS[journal]);
  } catch {
    // ignore storage failures (private browsing, etc.)
  }
}

// The profile's copy is what others see. Your own falls back to this browser's
// until it has been saved to the profile.
export function journalCover(person: Profile | null | undefined, journal: JournalKind, isSelf: boolean): string | null {
  return (person?.[COVER_COLUMNS[journal]] ?? (isSelf ? getLocalCover(journal) : null)) || null;
}
