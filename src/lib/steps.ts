import type { Draft } from "./draft";

/** What to do next in a lift. A set that is over but not rated yet comes back as "rate". */
export interface Step {
  kind: "warmup" | "set" | "rate";
  index: number;
}

export function nextStep({ warmups, warmed, sets }: Draft, skipWarmups = false): Step | null {
  const index = sets.findIndex((set) => set.rir === undefined);
  if (index === -1) return null;
  if (index === 0 && !sets[0].at && !skipWarmups && warmed < warmups.length) return { kind: "warmup", index: warmed };
  return { kind: sets[index].at ? "rate" : "set", index };
}

export function stepName(step: Step, { warmups, sets }: Draft): string {
  return step.kind === "warmup" ? `Warm-up ${step.index + 1} of ${warmups.length}` : `Set ${step.index + 1} of ${sets.length}`;
}
