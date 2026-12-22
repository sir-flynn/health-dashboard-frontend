import type { SessionExercise, SetResult } from "../types";
import { snapDown, stepWeight } from "./weights.ts";

/** "4 or more left" could be a lot more, so the weight goes up by at least this much. */
const TOO_LIGHT = 1.25;
const MOST = 1.5;
/** Reps that should be left when the weight is right. */
const SPARE = 2;

/**
 * What to do next on a lift that has never been done here, after a rated set.
 * It estimates the most someone could lift from the reps done and the reps left (Epley's formula).
 */
export function nextTry(exercise: SessionExercise, set: SetResult): { weightKg: number; reps: number } {
  const { weightKg = 0, reps = 0, rir = 0 } = set;
  const { repMin, repMax, increment, weights, barKg = 0 } = exercise;
  // The set may have been done before the weights of this machine were typed in.
  const same = snapDown(weightKg, 0, weights);
  if (rir > 0 && rir < 4 && reps >= repMin) return { weightKg: same, reps: repMin };
  const bothSides = exercise.loadMode === "per_side";
  const inTotal = (weight: number) => (bothSides ? weight * 2 + barKg : weight);
  const total = inTotal(weightKg);
  const share = (1 + (reps + rir) / 30) / (1 + (repMin + SPARE) / 30);
  const light = rir >= 4 && reps >= repMin;
  const goal = total * (light ? Math.min(MOST, Math.max(TOO_LIGHT, share)) : Math.min(1, share));
  const fits = snapDown(Math.max(0, bothSides ? (goal - barKg) / 2 : goal), increment, weights);
  // Only a bar can be lifted with nothing added.
  if (!light) return { weightKg: bothSides ? fits : Math.max(fits, Math.min(increment, weightKg)), reps: repMin };
  const step = snapDown(stepWeight(weightKg, 1, increment || 1, weights), 0, weights);
  // A big jump has to be earned with more reps first.
  if (inTotal(step) > total * MOST && reps < repMax) return { weightKg: same, reps: repMax };
  return { weightKg: Math.max(fits, step), reps: repMin };
}

/** Sets the sets still to come from the last one that was rated. Without one they stay as they are. */
export function settle(exercise: SessionExercise, sets: SetResult[]): SetResult[] {
  const last = sets.filter((set) => set.rir !== undefined).pop();
  if (!exercise.finding || !last) return sets;
  const next = nextTry(exercise, last);
  return sets.map((set) => (set.rir === undefined && !set.at ? { ...set, ...next } : set));
}
