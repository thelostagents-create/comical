import { useState } from "react";
import { Icon } from "./Icons";

const label = (n: number) => `${n} star${n > 1 ? "s" : ""}`;

// One button that opens the choices for narrowing a list to a star rating.
// 0 shows everything.
export default function StarFilter({ value, onChange }: { value: number; onChange: (stars: number) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ marginBottom: 12, flexShrink: 0 }}>
      <button
        type="button"
        className={`btn-secondary ${value ? "active" : ""}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="star" size={12} /> {value ? label(value) : "Filter stars"}
      </button>
      {open && (
        <div className="tabs-inline star-filter" role="group" aria-label="Filter by stars">
          {[0, 5, 4, 3, 2, 1].map((n) => (
            <button
              key={n}
              type="button"
              className={value === n ? "active" : ""}
              aria-pressed={value === n}
              aria-label={n ? label(n) : "Any rating"}
              onClick={() => {
                onChange(n);
                setOpen(false);
              }}
            >
              {n ? `${n}★` : "All"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
