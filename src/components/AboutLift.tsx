import type { SessionExercise } from "../types";

export function AboutLift({ exercise }: { exercise: SessionExercise }) {
  return (
    <>
      {exercise.technique?.length ? (
        <details>
          <summary>Get better at the push-off</summary>
          <ul className="tips">
            {exercise.technique.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {exercise.why || exercise.note ? (
        <details>
          <summary>Why this weight and this many sets</summary>
          {exercise.why ? <p>{exercise.why}</p> : null}
          {exercise.note ? <p>{exercise.note}</p> : null}
        </details>
      ) : null}
    </>
  );
}
