import { useState } from "react";

export function CopyField({ label, value }: { label: string; value: string }) {
  const [said, setSaid] = useState("Copy");
  return (
    <div className="copy">
      <div>
        <small>{label}</small>
        <code>{value}</code>
      </div>
      <button
        type="button"
        className="text"
        aria-label={`Copy ${label.toLowerCase()}`}
        onClick={() => {
          navigator.clipboard.writeText(value).then(
            () => setSaid("Copied"),
            () => setSaid("Press and hold"),
          );
        }}
      >
        <span aria-live="polite">{said}</span>
      </button>
    </div>
  );
}
