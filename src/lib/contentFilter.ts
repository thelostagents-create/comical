import { Filter } from "bad-words";

const filter = new Filter();

export function containsBlockedLanguage(text: string): boolean {
  return filter.isProfane(text);
}

// For showing other people's writing: blocked words become asterisks.
export function cleanLanguage(text: string): string {
  try {
    return filter.clean(text);
  } catch {
    // The library throws on some text that has no words in it.
    return text;
  }
}
