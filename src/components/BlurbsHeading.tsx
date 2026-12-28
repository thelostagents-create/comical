// The blurbs heading. Visitors get a button to open and close the list.
export default function BlurbsHeading({
  isSelf,
  count,
  open,
  onToggle,
}: {
  isSelf: boolean;
  count: number;
  open: boolean;
  onToggle: () => void;
}) {
  if (isSelf) return <div className="section-title">your blurbs</div>;
  return (
    <div className="section-title" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span>blurbs · {count}</span>
      <button className="btn-link" aria-expanded={open} onClick={onToggle}>
        {open ? "Hide" : "Show"}
      </button>
    </div>
  );
}
