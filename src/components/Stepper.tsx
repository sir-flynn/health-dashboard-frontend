import { useState } from "react";
import { trimNum } from "../lib/format";

/** Plus and minus, or tap the number to type one. */
export function Stepper({
  label,
  value,
  max = 600,
  onStep,
  onChange,
}: {
  label: string;
  value: number;
  max?: number;
  onStep: (direction: 1 | -1) => number;
  onChange: (value: number) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);

  function commit() {
    const next = Number((typed ?? "").replace(",", "."));
    if (typed?.trim() && Number.isFinite(next) && next >= 0 && next <= max) onChange(Math.round(next * 100) / 100);
    setTyped(null);
  }

  return (
    <div className="stepper">
      <button type="button" aria-label={`Less ${label}`} onClick={() => onChange(onStep(-1))}>
        −
      </button>
      {typed === null ? (
        <button type="button" className="stepper-value" aria-label={`${trimNum(value)} ${label}. Type a number`} onClick={() => setTyped(trimNum(value))}>
          {trimNum(value)}
          <small>{label}</small>
        </button>
      ) : (
        <input
          autoFocus
          inputMode="decimal"
          aria-label={label}
          value={typed}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setTyped(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") setTyped(null);
          }}
        />
      )}
      <button type="button" aria-label={`More ${label}`} onClick={() => onChange(onStep(1))}>
        +
      </button>
    </div>
  );
}
