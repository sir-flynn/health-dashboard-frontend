import type { Exercise, Slot } from "../types";

/** A lift in a workout, with the sets always filled in. */
export interface PlannedSlot {
  exerciseId: string;
  sets: number;
}

export function planned(slots: Slot[], lifts: Exercise[]): PlannedSlot[] {
  return slots.map(({ exerciseId, sets }) => ({ exerciseId, sets: sets || usualSets(lifts.find((lift) => lift.id === exerciseId)) }));
}

export function addSlot(slots: PlannedSlot[], lift: Exercise): PlannedSlot[] {
  return [...slots, { exerciseId: lift.id, sets: usualSets(lift) }];
}

export function moveSlot(slots: PlannedSlot[], index: number, by: 1 | -1): PlannedSlot[] {
  const next = [...slots];
  const [slot] = next.splice(index, 1);
  next.splice(index + by, 0, slot);
  return next;
}

/** The sets a workout has today, after what a rough day took off. The API works it out the same way. */
export function setsNow({ sets }: Slot, lift: Exercise): number {
  if (!sets) return lift.sets;
  if (!lift.raised) return Math.min(sets, lift.sets);
  return Math.max(1, Math.min(lift.minSets ?? 1, sets), sets - (usualSets(lift) - lift.sets));
}

/** A rough day may have taken a set off for now, which is not what was planned. */
function usualSets(lift?: Exercise): number {
  return Math.max(lift?.sets ?? 1, lift?.planSets ?? 0);
}
