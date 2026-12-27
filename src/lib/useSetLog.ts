import { useEffect, useState } from "react";
import type { SessionExercise, SetResult, Warmup } from "../types";
import { settle } from "./findWeight";
import { snapDown } from "./weights";
import { readDraft, writeDraft, type Draft } from "./draft";

/** What has been done so far on one lift. Every change is kept on the phone until it is saved. */
export function useSetLog(sessionId: string, exercise: SessionExercise) {
  const [log, setLog] = useState(() => readDraft(sessionId, exercise.exerciseId) ?? startingLog(exercise));

  useEffect(() => {
    writeDraft(sessionId, exercise.exerciseId, log);
  }, [sessionId, exercise.exerciseId, log]);

  return {
    log,
    setFeedback: (feedback: string) => setLog((current) => ({ ...current, feedback })),
    patchSet: (index: number, patch: SetResult) =>
      setLog((current) => {
        const sets = current.sets.map((set, i) => {
          if (i === index) return { ...set, ...patch };
          // A new weight carries to the sets still to come.
          if (i > index && set.rir === undefined && patch.weightKg !== undefined) return { ...set, weightKg: patch.weightKg };
          return set;
        });
        return { ...current, sets: sets[index].rir === undefined ? sets : settle(exercise, sets) };
      }),
    /** Moves everything still to come onto the weights of this machine. */
    refit: (fresh: SessionExercise) =>
      setLog((current) => {
        const last = current.sets.filter((set) => set.rir !== undefined).pop();
        const weightKg = last ? snapDown(last.weightKg ?? 0, 0, fresh.weights) : fresh.baselineWeight;
        const sets = current.sets.map((set) => (set.rir === undefined && !set.at ? { ...set, weightKg } : set));
        return {
          ...current,
          warmups: [...current.warmups.slice(0, current.warmed), ...(fresh.warmups ?? []).slice(current.warmed)],
          sets: settle(fresh, sets),
        };
      }),
    patchWarmup: (index: number, patch: Partial<Warmup>) =>
      setLog((current) => ({ ...current, warmups: current.warmups.map((w, i) => (i === index ? { ...w, ...patch } : w)) })),
    countWarmup: () => setLog((current) => ({ ...current, warmed: current.warmed + 1 })),
    skipWarmups: () => setLog((current) => ({ ...current, skipped: true })),
    addSet: () =>
      setLog((current) => {
        const { weightKg, reps, seconds } = current.sets[current.sets.length - 1];
        return { ...current, sets: settle(exercise, [...current.sets, { weightKg, reps, seconds }]) };
      }),
    removeSet: (index: number) => setLog((current) => ({ ...current, sets: settle(exercise, current.sets.filter((_, i) => i !== index)) })),
  };
}

function startingLog(exercise: SessionExercise): Draft {
  const feedback = exercise.feedback || "";
  if (exercise.status === "done") {
    const warmups = exercise.actualWarmups || [];
    return { warmups, warmed: warmups.length, sets: exercise.actualSets || [], feedback };
  }
  const sets = Array.from({ length: exercise.sets }, (): SetResult => {
    const loaded = exercise.loadMode === "kg" || exercise.loadMode === "per_side";
    return loaded ? { weightKg: exercise.baselineWeight, ...plannedAmount(exercise) } : plannedAmount(exercise);
  });
  return { warmups: exercise.warmups || [], warmed: 0, sets, feedback };
}

/** The reps to aim for, or the seconds for a hold. */
export function plannedAmount(exercise: SessionExercise): SetResult {
  if (exercise.loadMode === "seconds") return { seconds: exercise.durationSec || 45 };
  return { reps: exercise.targetReps || exercise.repMin };
}
