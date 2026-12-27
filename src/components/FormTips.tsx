import type { SessionExercise } from "../types";

export function FormTips({ technique }: Pick<SessionExercise, "technique">) {
  if (!technique?.length) return null;
  return (
    <details>
      <summary>Form tips</summary>
      <ul className="tips">
        {technique.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </details>
  );
}
