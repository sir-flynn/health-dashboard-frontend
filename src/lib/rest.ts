import type { SessionExercise, SetResult } from "../types";

export const WARMUP_REST = 60;
/** Losing this many reps from one set to the next means the last rest was too short. */
const BIG_DROP = 2;
/** Seconds of a hold that count like one rep. */
const HOLD_STEP = 5;

export interface Rest {
  /** When the set ended, in milliseconds. */
  startedAt: number;
  seconds: number;
  /** The alarm has sounded. */
  rung?: boolean;
}

/** Rest after one set: the learned rest, longer after a set to the limit or a big drop, shorter after an easy one. */
export function restAfter(exercise: SessionExercise, set?: SetResult, before?: SetResult): number {
  const base = exercise.restSec || 90;
  if (set?.rir === undefined) return base;
  const dropped = before?.rir !== undefined && before.weightKg === set.weightKg && capacity(before) - capacity(set) >= BIG_DROP;
  if (set.rir === 0 || dropped) return Math.max(base, Math.min(base + 30, exercise.restMax ?? base + 30));
  if (set.rir >= 3) return Math.min(base, Math.max(base - 15, exercise.restMin ?? base - 15));
  return base;
}

/** The reps done and the reps left, or the same for a hold in steps. */
function capacity({ reps, seconds, rir }: SetResult): number {
  return (reps ?? (seconds ?? 0) / HOLD_STEP) + (rir ?? 0);
}

export function restEnd(rest: Rest): number {
  return rest.startedAt + rest.seconds * 1000;
}

/** Seconds left. It goes below zero once the rest has run over. */
export function restLeft(rest: Rest, now: number): number {
  return (restEnd(rest) - now) / 1000;
}

/** Makes a rest longer or shorter. An alarm that has sounded only sounds again if there is time left. */
export function shiftRest(rest: Rest, delta: number, now: number): Rest {
  const next = { ...rest, seconds: Math.max(0, rest.seconds + delta) };
  return { ...next, rung: rest.rung && restLeft(next, now) <= 0 };
}

export function clock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
