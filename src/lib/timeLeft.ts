import type { SessionExercise } from "../types";
import type { Draft } from "./draft.ts";
import { repSeconds } from "./pacer.ts";
import { restAfter, WARMUP_REST } from "./rest.ts";
import { nextStep } from "./steps.ts";

/** A guess for a set without a pacer. */
const UNPACED = 40;

/** Seconds until the last set of a lift is done: the rest that is running, then every set still to come and the rests between them. */
export function liftSeconds(exercise: SessionExercise, log: Draft, resting: number): number {
  const { tempo } = exercise;
  const work = (reps = 0) => (tempo ? repSeconds(tempo) * reps : UNPACED);
  const rated = log.sets.filter((set) => set.rir !== undefined);
  const between = restAfter(exercise, rated.at(-1), rated.at(-2));
  const warmups = nextStep(log)?.kind === "warmup" ? log.warmups.slice(log.warmed) : [];
  const todo = [
    ...warmups.map((set) => ({ work: work(set.reps), rest: WARMUP_REST })),
    ...log.sets.filter((set) => set.rir === undefined && !set.at).map((set) => ({ work: set.seconds ?? work(set.reps), rest: between })),
  ];
  if (!todo.length) return 0;
  const total = todo.reduce((sum, set) => sum + set.work + set.rest, Math.max(0, resting));
  return total - todo[todo.length - 1].rest;
}

export function aboutMinutes(seconds: number): string {
  return seconds <= 0 ? "0" : `~${Math.max(1, Math.round(seconds / 60))}`;
}
