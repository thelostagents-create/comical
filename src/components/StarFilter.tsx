// Narrows a list to one star rating; 0 shows everything.
export default function StarFilter({ value, onChange }: { value: number; onChange: (stars: number) => void }) {
  return (
    <div className="tabs-inline star-filter" role="group" aria-label="Filter by stars">
      {[0, 5, 4, 3, 2, 1].map((n) => (
        <button
          key={n}
          type="button"
          className={value === n ? "active" : ""}
          aria-pressed={value === n}
          aria-label={n ? `${n} star${n > 1 ? "s" : ""}` : "Any rating"}
          onClick={() => onChange(n)}
        >
          {n ? `${n}★` : "All"}
        </button>
      ))}
    </div>
  );
}
