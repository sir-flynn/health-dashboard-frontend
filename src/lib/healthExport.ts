import type { ExportedRun, HeartSession, HeartSync, SyncedWorkout } from "../types";
import { openInZip } from "./zip.ts";

interface Reading {
  at: number;
  time: string;
  value: string;
}

interface Sleep {
  from: number;
  to: number;
  start: string;
  end: string;
}

/** Everything in the export that can matter to a gym session. */
export interface HealthExport {
  heart: Reading[];
  resting: Reading[];
  weight: Reading[];
  sleep: Sleep[];
  workouts: (SyncedWorkout & { from: number; to: number })[];
  /** Every run in the export, however old. */
  runs: ExportedRun[];
}

const DAY = 24 * 3600;
/** A body weight this old still counts. */
const WEEK = 7 * DAY;
/** Last night's sleep can start this long before midnight. */
const EVENING = 6 * 3600;
const STRENGTH = /Strength|CoreTraining/;
const KINDS = {
  HKQuantityTypeIdentifierHeartRate: "heart",
  HKQuantityTypeIdentifierRestingHeartRate: "resting",
  HKQuantityTypeIdentifierBodyMass: "weight",
} as const;
const SLEEP = "HKCategoryTypeIdentifierSleepAnalysis";
const ENERGY = "HKQuantityTypeIdentifierActiveEnergyBurned";
const DISTANCE = "HKQuantityTypeIdentifierDistanceWalkingRunning";
const ACTIVITY = "HKWorkoutActivityType";
const KG: Record<string, number> = { kg: 1, lb: 0.45359237, st: 6.35029318 };
const KJ = 4.184;
const METRES: Record<string, number> = { km: 1000, mi: 1609.344, m: 1 };
const SECONDS: Record<string, number> = { min: 60, s: 1, sec: 1, hr: 3600 };

/** Apple writes "2026-12-19 08:00:05 +0000". Safari needs it as ISO. */
function iso(text: string): string {
  return text.replace(/^(\S+) (\S+) ([+-]\d\d)(\d\d)$/, "$1T$2$3:$4");
}

function seconds(time: string): number {
  return Date.parse(time) / 1000;
}

function attribute(line: string, name: string): string {
  const start = line.indexOf(` ${name}="`);
  if (start === -1) return "";
  const from = start + name.length + 3;
  return line.slice(from, line.indexOf('"', from));
}

function kcal(value: string, unit: string): number {
  const amount = Number(value) || 0;
  return unit === "kJ" ? amount / KJ : amount;
}

/** Zero when it is missing or in a unit this does not know. */
function scaled(value: string, unit: string, scales: Record<string, number>): number {
  return (Number(value) || 0) * (scales[unit] ?? 0);
}

/** Collects what matters, one line at a time. Anything but runs from before `since` (Unix seconds) is skipped. */
export function collector(since: number) {
  const out: HealthExport = { heart: [], resting: [], weight: [], sleep: [], workouts: [], runs: [] };
  let workout: HealthExport["workouts"][number] | null = null;
  let run: ExportedRun | null = null;

  function record(line: string) {
    const type = attribute(line, "type");
    if (type !== SLEEP && !(type in KINDS)) return;
    const start = iso(attribute(line, "startDate"));
    const at = seconds(start);
    if (!(at >= since)) return;
    const value = attribute(line, "value");
    if (type === SLEEP) {
      const end = iso(attribute(line, "endDate"));
      if (value.includes("Asleep")) out.sleep.push({ from: at, to: seconds(end), start, end });
      return;
    }
    const kind = KINDS[type as keyof typeof KINDS];
    const amount = kind === "weight" ? String(Number(value) * (KG[attribute(line, "unit")] ?? NaN)) : value;
    out[kind].push({ at, time: start, value: amount });
  }

  function line(text: string) {
    if (text.includes("<Record ")) return record(text);
    if (text.includes("<Workout ")) {
      const start = iso(attribute(text, "startDate"));
      const end = iso(attribute(text, "endDate"));
      const from = seconds(start);
      const type = attribute(text, "workoutActivityType").replace(ACTIVITY, "");
      workout = null;
      run = null;
      if (type === "Running") {
        const metres = scaled(attribute(text, "totalDistance"), attribute(text, "totalDistanceUnit"), METRES);
        run = { start, end, metres, seconds: scaled(attribute(text, "duration"), attribute(text, "durationUnit"), SECONDS) };
        out.runs.push(run);
      }
      if (!(from >= since)) return;
      workout = {
        from,
        to: seconds(end),
        start,
        end,
        type,
        kcal: kcal(attribute(text, "totalEnergyBurned"), attribute(text, "totalEnergyBurnedUnit")),
      };
      out.workouts.push(workout);
      return;
    }
    if (!text.includes("<WorkoutStatistics ")) return;
    const type = attribute(text, "type");
    if (workout && type === ENERGY) workout.kcal = kcal(attribute(text, "sum"), attribute(text, "unit"));
    if (run && type === DISTANCE) run.metres = scaled(attribute(text, "sum"), attribute(text, "unit"), METRES);
  }

  return { line, out };
}

export async function readExport(file: Blob, since: number, onProgress: (megabytes: number) => void): Promise<HealthExport> {
  const stream = await openInZip(file, (name) => /^[^/]+\/[^/]+\.xml$/.test(name) && !name.endsWith("_cda.xml"));
  if (!stream) throw new Error("That zip is not a Health export.");
  const { line, out } = collector(since);
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  let read = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    read += value.length;
    const lines = (rest + decoder.decode(value, { stream: true })).split("\n");
    rest = lines.pop() ?? "";
    lines.forEach(line);
    onProgress(Math.round(read / 1e6));
  }
  line(rest);
  return out;
}

/** Picks out what belongs to one session, so nothing else leaves the phone. Null when there is nothing. */
export function forSession(data: HealthExport, session: HeartSession): HeartSync | null {
  const midnight = new Date(`${session.date}T00:00:00`).getTime() / 1000;
  const dayEnd = midnight + DAY;
  const overlaps = (item: { from: number; to: number }, from: number, to: number) => item.to > from && item.from < to;
  // With only a date to go on, a run that day must not be taken for the gym.
  const workouts = data.workouts.filter((w) =>
    session.from ? overlaps(w, session.from, session.to ?? dayEnd) : STRENGTH.test(w.type) && overlaps(w, midnight, dayEnd),
  );
  const starts = [session.from, ...workouts.map((w) => w.from)].filter((n) => n !== undefined);
  if (!starts.length) return null;
  const from = Math.min(...starts);
  const to = Math.max(session.to ?? 0, ...workouts.map((w) => w.to));
  const heart = data.heart.filter((r) => r.at >= from && r.at <= to);
  if (!heart.length && !workouts.length) return null;
  return {
    sessionId: session.id,
    heart: lists(heart),
    resting: lists(data.resting.filter((r) => r.at >= midnight && r.at < dayEnd)),
    weight: lists(data.weight.filter((r) => r.at > from - WEEK && r.at <= from)),
    sleep: data.sleep.filter((s) => overlaps(s, midnight - EVENING, from)).map(({ start, end }) => ({ start, end })),
    workouts: workouts.map(({ start, end, type, kcal }) => ({ start, end, type, kcal })),
  };
}

function lists(readings: Reading[]): HeartSync["heart"] {
  return { times: readings.map((r) => r.time).join("\n"), values: readings.map((r) => r.value).join("\n") };
}
