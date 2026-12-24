// Who can read the blurb being written.
export default function BlurbAudience({
  hidden,
  onChange,
  note,
}: {
  hidden: boolean;
  onChange: (hidden: boolean) => void;
  note: string;
}) {
  return (
    <div style={{ marginTop: 8 }}>
      <div className="tabs-inline" role="group" aria-label="Who can read this blurb" style={{ marginBottom: 6 }}>
        {(
          [
            [false, "Public"],
            [true, "Private"],
          ] as const
        ).map(([value, label]) => (
          <button key={label} type="button" className={hidden === value ? "active" : ""} aria-pressed={hidden === value} style={{ flex: 1 }} onClick={() => onChange(value)}>
            {label}
          </button>
        ))}
      </div>
      <div className="review-note">{hidden ? "Private: only you can see this blurb." : note}</div>
    </div>
  );
}
