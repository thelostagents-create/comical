import { useState } from "react";

export default function WatchPoster({ url, title, style }: { url: string | null; title: string; style?: React.CSSProperties }) {
  // Some of OMDb's poster links are dead.
  const [broken, setBroken] = useState(false);
  return url && !broken ? (
    <img className="cover" src={url} alt="" loading="lazy" style={style} onError={() => setBroken(true)} />
  ) : (
    <div className="cover" style={style}>
      {title.slice(0, 2).toUpperCase()}
    </div>
  );
}
