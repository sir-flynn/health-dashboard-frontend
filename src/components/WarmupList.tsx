import { loadUnit, trimNum } from "../lib/format";
import { platesLabel } from "../lib/weights";
import type { SessionExercise, Warmup } from "../types";
import { SetControls } from "./SetControls";

export function WarmupList({
  exercise,
  warmups,
  done,
  onChange,
  onDone,
}: {
  exercise: SessionExercise;
  warmups: Warmup[];
  done: number;
  onChange: (index: number, patch: Partial<Warmup>) => void;
  onDone: () => void;
}) {
  const perSide = exercise.loadMode === "per_side";
  const unloaded = exercise.loadMode === "bodyweight";
  return (
    <section>
      <h2>Warm-up for this muscle</h2>
      <ol className="sets">
        {warmups.map((warmup, index) => {
          const text = unloaded ? `${warmup.reps} reps` : `${trimNum(warmup.weightKg)} ${loadUnit(exercise)} × ${warmup.reps}`;
          if (index !== done) {
            return (
              <li key={index} className={index < done ? "set is-rated" : "set"}>
                <p className="set-line">
                  <strong>{text}</strong>
                  <small>{index < done ? "Done" : "To do"}</small>
                </p>
              </li>
            );
          }
          return (
            <li key={index} className="set is-open">
              {warmup.note ? <p className="quiet">{warmup.note}</p> : null}
              {perSide ? <p className="quiet">{platesLabel(warmup.weightKg, exercise)}</p> : null}
              <SetControls exercise={exercise} value={warmup} onChange={(patch) => onChange(index, patch)} />
              <button type="button" className="ghost" onClick={onDone}>
                Warm-up set done
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
