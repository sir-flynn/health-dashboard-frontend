import { useState } from "react";
import { api } from "../api";
import type { Exercise } from "../types";

/** The lifts someone added, to rename one or take out one that was never used. */
export function OwnLifts({ lifts, onChange }: { lifts: Exercise[]; onChange: () => Promise<void> }) {
  const [names, setNames] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!lifts.length) return null;

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await work();
      await onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Your own lifts</h2>
      {lifts.map(({ id, name }) => {
        const typed = names[id] ?? name;
        return (
          <div key={id} className="own-lift">
            <input className="line-input" aria-label={`Name of ${name}`} maxLength={40} autoComplete="off" value={typed} onChange={(event) => setNames({ ...names, [id]: event.target.value })} />
            <div className="slot-moves">
              <button type="button" className="text" disabled={busy || !typed.trim() || typed.trim() === name} onClick={() => void run(() => api.renameLift(id, typed))}>Save name</button>
              <button type="button" className="text" disabled={busy} aria-label={`Remove ${name}`} onClick={() => void run(() => api.removeLift(id))}>Remove</button>
            </div>
          </div>
        );
      })}
      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
