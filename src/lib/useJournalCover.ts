import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import type { Profile } from "../types";
import { updateProfile } from "./data";
import { COVER_COLUMNS, getLocalCover, journalCover, setLocalCover, type JournalKind } from "./journalPrefs";

// The cover of your journal, or (given `owner`) someone else's.
export function useJournalCover(journal: JournalKind, owner?: Profile) {
  const { profile, refreshProfile } = useAuth();
  const isSelf = !owner || owner.id === profile?.id;
  const column = COVER_COLUMNS[journal];
  const [cover, setCover] = useState(() => journalCover(isSelf ? profile : owner, journal, isSelf));

  async function save(url: string) {
    setLocalCover(url || null, journal);
    setCover(url || null);
    // The column is missing until 0019_public_journals.sql has been run.
    if (!profile || profile[column] === undefined) return;
    try {
      await updateProfile(profile.id, { [column]: url });
      await refreshProfile();
      // The profile has it now; a copy left here could show up for another account.
      setLocalCover(null, journal);
    } catch {
      // Still saved in this browser.
    }
  }

  return { cover, save, isSelf };
}

// Covers picked before they were stored on the profile are only in this browser.
// Moving them over when the app opens is what lets other people see them.
export function useSyncJournalCovers() {
  const { profile, refreshProfile } = useAuth();

  useEffect(() => {
    if (!profile) return;
    const journals = (["comics", "tv"] as const).filter(
      (journal) => profile[COVER_COLUMNS[journal]] === null && getLocalCover(journal),
    );
    if (journals.length === 0) return;
    async function move() {
      const covers = journals.map((journal) => [COVER_COLUMNS[journal], getLocalCover(journal)!]);
      await updateProfile(profile!.id, Object.fromEntries(covers));
      await refreshProfile();
      journals.forEach((journal) => setLocalCover(null, journal));
    }
    move().catch(() => {}); // Still in this browser, so it's tried again next time.
  }, [profile, refreshProfile]);
}
