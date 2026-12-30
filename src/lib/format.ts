import type { Exercise, SessionExercise, SetHeart, SetResult, Unit, Warmup } from "../types";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDate(date: string, label?: string): string {
  if (label) return label;
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return `${d} ${months[m - 1]} ${y}`;
}

export function trimNum(n: number): string {
  return String(Math.round(n * 100) / 100);
}

type Loaded = { loadMode: string; unit?: Unit };

export function unitOf(lift: { unit?: Unit }): Unit {
  return lift.unit ?? "kg";
}

/** The unit with "a side" after it when the plates are counted on one side. */
export function loadUnit(lift: Loaded): string {
  return lift.loadMode === "per_side" ? `${unitOf(lift)} a side` : unitOf(lift);
}

export function weightLabel(lift: Loaded, weight: number, duration?: number): string {
  if (lift.loadMode === "bodyweight") return "Bodyweight";
  if (lift.loadMode === "seconds") return `${duration || 0} sec`;
  return `${trimNum(weight)} ${loadUnit(lift)}`;
}

/** Body weight comes from Apple Health in kg. */
export function bodyLabel(kg: number, unit: Unit): string {
  return unit === "lb" ? `${Math.round(kg * 2.20462262)} lb` : `${trimNum(Math.round(kg * 10) / 10)} kg`;
}

export function rangeLabel(sets: number, repMin: number, repMax: number, mode: string, duration?: number): string {
  if (mode === "seconds") return `${sets} × ${duration || 0} sec`;
  if (repMin === repMax) return `${sets} × ${repMin}`;
  return `${sets} × ${repMin}–${repMax}`;
}

export function exerciseRange(ex: Exercise | SessionExercise): string {
  const sets = "sets" in ex ? ex.sets : 0;
  return rangeLabel(sets, ex.repMin, ex.repMax, ex.loadMode, ex.durationSec);
}

export function warmupLine(warmups: Warmup[] | undefined, unit: Unit): string {
  if (!warmups?.length) return "";
  return warmups.map((w) => (w.weightKg ? `${trimNum(w.weightKg)} ${unit} × ${w.reps}` : `${w.reps} reps`)).join(", then ");
}

export function setLabel(lift: Loaded, set: SetResult): string {
  if (lift.loadMode === "seconds") return `${set.seconds || 0} sec`;
  if (lift.loadMode === "bodyweight") return `${set.reps || 0} reps`;
  return `${trimNum(set.weightKg || 0)} ${loadUnit(lift)} × ${set.reps || 0}`;
}

export function reserveLabel(rir: number, timed: boolean): string {
  const most = rir >= 4 ? "+" : "";
  return timed ? `${rir * 5}${most} sec left` : `${rir}${most} left`;
}

export function pulseLabel(heart?: SetHeart): string {
  if (!heart?.peak) return "";
  return heart.low && heart.low < heart.peak ? `${heart.peak} then ${heart.low} bpm` : `${heart.peak} bpm`;
}

export function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}

export function kindLabel(kind: string): string {
  if (kind === "test") return "Equipment test";
  if (kind === "legacy") return "Before the plan";
  if (kind === "planned") return "Planned session";
  if (kind === "home") return "At home";
  return "Gym session";
}

type Prescribed = Loaded & {
  weightKg?: number;
  baselineWeight?: number;
  durationSec?: number;
  sets: number;
  repMin: number;
  repMax: number;
};

export function plateValue(ex: Prescribed): { value: string; unit: string } {
  if (ex.loadMode === "seconds") return { value: String(ex.durationSec || 0), unit: "seconds" };
  if (ex.loadMode === "bodyweight") {
    const value = ex.repMin === ex.repMax ? String(ex.repMin) : `${ex.repMin}–${ex.repMax}`;
    return { value, unit: "reps" };
  }
  const weight = ex.baselineWeight ?? ex.weightKg ?? 0;
  return { value: trimNum(weight), unit: loadUnit(ex) };
}

export function capitalize(value: string): string {
  return value.slice(0, 1).toUpperCase() + value.slice(1);
}

/** The day of the week of a date such as 2026-12-24, in lower case. */
export function weekdayOf(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }).toLowerCase();
}
