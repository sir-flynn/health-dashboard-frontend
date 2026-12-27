import type { SessionExercise } from "../types";

export function AboutLift({ exercise: { why, note } }: { exercise: SessionExercise }) {
  if (!why && !note) return null;
  return (
    <details>
      <summary>Why this weight and this many sets</summary>
      {why ? <p>{why}</p> : null}
      {note ? <p>{note}</p> : null}
    </details>
  );
}
