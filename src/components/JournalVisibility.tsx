import { useState } from "react";
import { useAuth } from "../auth";
import { updateProfile } from "../lib/data";
import type { JournalKind } from "../lib/journalPrefs";

// The same setting as under Edit profile, on the journal itself.
export default function JournalVisibility({ journal }: { journal: JournalKind }) {
  const { profile, refreshProfile } = useAuth();
  const column = journal === "tv" ? "tv_journal_public" : "comic_journal_public";
  const [picked, setPicked] = useState<boolean | null>(null);
  const [error, setError] = useState("");

  // The setting needs 0019_public_journals.sql.
  if (!profile || profile[column] === undefined) return null;
  const shared = picked ?? profile[column];

  async function choose(value: boolean) {
    setPicked(value);
    setError("");
    try {
      await updateProfile(profile!.id, { [column]: value });
      await refreshProfile();
    } catch {
      setError("Couldn't save that. Try again.");
    }
    setPicked(null);
  }

  return (
    <div style={{ marginBottom: 12 }}>
      <div className="tabs-inline" role="group" aria-label="Who can see this journal" style={{ marginBottom: 6 }}>
        <button className={shared ? "active" : ""} aria-pressed={shared} style={{ flex: 1 }} onClick={() => choose(true)}>
          On my profile
        </button>
        <button className={shared ? "" : "active"} aria-pressed={!shared} style={{ flex: 1 }} onClick={() => choose(false)}>
          Private
        </button>
      </div>
      <div style={{ fontSize: 12, color: "var(--text-dim)", textAlign: "center" }}>
        {shared
          ? "Visible to others: anyone on Comical can see this journal, including your blurbs and history."
          : journal === "tv"
            ? "Only you can see your TV journal, and your blurbs stay out of public reviews."
            : "Hidden from your profile. Comics you read still show in the Feed, and your reviews stay public."}
      </div>
      {error && <div className="auth-error">{error}</div>}
    </div>
  );
}
