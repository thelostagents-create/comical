import { listStatus, type WatchRow } from "../lib/watch";
import { Icon } from "./Icons";
import WatchPoster from "./WatchPoster";

// A poster with the same "watched" and "starred" badges as comic covers.
export default function WatchCover({ row }: { row: WatchRow }) {
  return (
    <div className="cover-wrap">
      <WatchPoster url={row.poster_url} title={row.title} />
      {listStatus(row) === "completed" && (
        <div className={`stamp${row.starred ? " stamp-shifted" : ""}`} aria-label="Watched">
          <Icon name="check" size={11} />
        </div>
      )}
      {row.starred && (
        <div className="pinned-star" aria-label="Starred">
          <Icon name="star" size={11} />
        </div>
      )}
    </div>
  );
}
