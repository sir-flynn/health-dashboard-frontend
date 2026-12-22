import type { Exercise } from "../types";

/** The lifts in the plan that this workout does not have, by muscle. */
export function LiftPicker({ lifts, onPick }: { lifts: Exercise[]; onPick: (lift: Exercise) => void }) {
  const muscles = [...new Set(lifts.map((lift) => lift.muscle))].sort();
  if (!lifts.length) return null;
  return (
    <details>
      <summary>Add a lift</summary>
      {muscles.map((muscle) => (
        <section key={muscle} className="lift-group">
          <h2>{muscle}</h2>
          {lifts
            .filter((lift) => lift.muscle === muscle)
            .map((lift) => (
              <button key={lift.id} type="button" className="ghost" onClick={() => onPick(lift)}>
                {lift.name}
              </button>
            ))}
        </section>
      ))}
    </details>
  );
}
