import { useState } from "react";

/** Asks once more before a workout goes. */
export function RemoveWorkout({ busy, onRemove }: { busy: boolean; onRemove: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="ghost" onClick={() => setAsking(true)}>
        Remove this workout
      </button>
    );
  }
  return (
    <section className="remove">
      <p>It comes out of your plan. Everything you have logged stays, and so do its lifts.</p>
      <div className="row-actions">
        <button type="button" className="danger" disabled={busy} onClick={onRemove}>Remove it</button>
        <button type="button" className="ghost" onClick={() => setAsking(false)}>Keep it</button>
      </div>
    </section>
  );
}
