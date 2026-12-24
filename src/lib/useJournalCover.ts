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
    } catch {
      // Still saved in this browser.
    }
  }

  useEffect(() => {
    // Covers picked before they were stored on the profile.
    const local = getLocalCover(journal);
    if (isSelf && profile?.[column] === null && local) save(local);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { cover, save, isSelf };
}
