import { unitOf } from "../lib/format";
import { stepWeight } from "../lib/weights";
import type { SessionExercise } from "../types";
import { Stepper } from "./Stepper";

interface Numbers {
  weightKg?: number;
  reps?: number;
  seconds?: number;
}

const MAX_REPS = 50;
/** The API refuses anything heavier. */
const MAX_WEIGHT = { kg: 500, lb: 1100 };

/** The weight and the reps or seconds, for a warm-up or a working set. */
export function SetControls({ exercise, value, onChange }: { exercise: SessionExercise; value: Numbers; onChange: (patch: Numbers) => void }) {
  const { loadMode, increment, weights } = exercise;
  const { weightKg = 0, reps = 0, seconds = 0 } = value;
  return (
    <div className="set-controls">
      {loadMode === "kg" || loadMode === "per_side" ? (
        <Stepper
          label={loadMode === "per_side" ? `${unitOf(exercise)}/side` : unitOf(exercise)}
          value={weightKg}
          max={MAX_WEIGHT[unitOf(exercise)]}
          onStep={(direction) => stepWeight(weightKg, direction, increment || 1, weights)}
          onChange={(next) => onChange({ weightKg: next })}
        />
      ) : null}
      {loadMode === "seconds" ? (
        <Stepper label="sec" value={seconds} onStep={(direction) => Math.max(0, seconds + direction * 5)} onChange={(next) => onChange({ seconds: Math.round(next) })} />
      ) : (
        <Stepper
          label="reps"
          value={reps}
          onStep={(direction) => Math.min(MAX_REPS, Math.max(0, reps + direction))}
          onChange={(next) => onChange({ reps: Math.min(MAX_REPS, Math.round(next)) })}
        />
      )}
    </div>
  );
}
