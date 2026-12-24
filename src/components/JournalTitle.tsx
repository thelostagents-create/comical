import { useAuth } from "../auth";
import type { Profile } from "../types";

// A journal's heading. A renamed one still says whether it's comics or TV.
export default function JournalTitle({ journal, owner }: { journal: "comics" | "tv"; owner?: Profile }) {
  const { profile } = useAuth();
  const person = owner ?? profile;
  const custom = person?.card?.journalNames?.[journal]?.trim();
  const kind = journal === "tv" ? "TV Journal" : "Comic Journal";
  const whose = owner ? `${owner.nickname.trim() || owner.username}'s ${kind}` : kind;

  return (
    <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
      <div className="page-title" style={{ margin: 0 }}>
        {custom || (owner ? whose : `My ${kind}`)}
      </div>
      {custom && <div className="sub">{whose}</div>}
    </div>
  );
}
