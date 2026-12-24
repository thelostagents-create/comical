// The comic journal and the TV journal each have their own cover.
const KEYS = { comics: "comical:journal-cover", tv: "comical:tv-journal-cover" };

export function getJournalCover(journal: keyof typeof KEYS = "comics"): string | null {
  try {
    return localStorage.getItem(KEYS[journal]);
  } catch {
    return null;
  }
}

export function setJournalCover(url: string | null, journal: keyof typeof KEYS = "comics") {
  try {
    if (url) localStorage.setItem(KEYS[journal], url);
    else localStorage.removeItem(KEYS[journal]);
  } catch {
    // ignore storage failures (private browsing, etc.)
  }
}
