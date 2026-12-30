import type { SessionExercise, Tempo } from "../types";

export type PhaseName = "lift" | "top" | "lower" | "rest";

export interface Beat {
  rep: number;
  phase: PhaseName;
  seconds: number;
  /** Seconds left in this phase. */
  remaining: number;
  /** 0 at the bottom of the movement, 1 at the top. */
  height: number;
  /** Counts up through the rep. Each new value is one buzz. */
  pulse: number;
}

/** Buzzes per stroke. They are spaced by distance, so a faster stroke buzzes faster. */
const PULSES = 10;

const WORDS: Record<PhaseName, string> = { lift: "Drive", top: "Squeeze", lower: "Lower", rest: "Pause" };

/** At the bottom of a weight stack you stop just short, so it says so. After the last rep the weight goes down. */
export function phaseWord(phase: PhaseName, { weights, tempo, loadMode }: SessionExercise, last: boolean): string {
  if (last && phase === "rest" && tempo?.first === "lift") return loadMode === "bodyweight" ? "Done" : "Set down";
  if (phase === "rest") return weights?.length ? "Hover" : WORDS.rest;
  return { lift: tempo?.liftWord, top: tempo?.topWord, lower: tempo?.lowerWord }[phase] ?? WORDS[phase];
}

export function bottomTip({ weights, tempo }: SessionExercise): string {
  if (tempo?.liftWord) return "Pause: stay relaxed, then go again.";
  return weights?.length
    ? "Hover: stop just above the stack, then drive again. Set it down after the last rep."
    : "Pause: stay tight at the bottom, then drive again.";
}

export function repSeconds(tempo: Tempo): number {
  return tempo.lift + tempo.top + tempo.lower + tempo.rest;
}

function order(tempo: Tempo): PhaseName[] {
  return tempo.first === "lift" ? ["lift", "top", "lower", "rest"] : ["lower", "rest", "lift", "top"];
}

/** Where a paced set should be after a number of seconds. */
export function beatAt(tempo: Tempo, elapsed: number): Beat {
  const length = repSeconds(tempo);
  const rep = Math.floor(elapsed / length);
  let left = elapsed - rep * length;
  const phases = order(tempo).filter((phase) => tempo[phase] > 0);
  let index = 0;
  while (index < phases.length - 1 && left >= tempo[phases[index]]) {
    left -= tempo[phases[index]];
    index++;
  }
  const phase = phases[index];
  const eased = (1 - Math.cos(Math.PI * Math.min(1, left / tempo[phase]))) / 2;
  const moving = phase === "lift" || phase === "lower";
  const heights: Record<PhaseName, number> = { lift: eased, top: 1, lower: 1 - eased, rest: 0 };
  return {
    rep,
    phase,
    seconds: tempo[phase],
    remaining: Math.max(0, tempo[phase] - left),
    height: heights[phase],
    pulse: index * PULSES + (moving ? Math.min(PULSES - 1, Math.floor(eased * PULSES)) : 0),
  };
}
