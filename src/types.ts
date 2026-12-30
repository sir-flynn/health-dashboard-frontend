export type Unit = "kg" | "lb";

/** "kg" is one weight for the whole lift, whichever unit the log is in. */
export type LoadMode = "kg" | "per_side" | "bodyweight" | "seconds";

export interface Tempo {
  first: "lift" | "lower";
  lift: number;
  top: number;
  lower: number;
  rest: number;
  /** What the pacer says instead of its usual words. A topWord means there is something to do at the top. */
  liftWord?: string;
  topWord?: string;
  lowerWord?: string;
}

export interface SwapOption {
  id: string;
  label: string;
}

export interface Equipment {
  /** The unit of every weight on this lift, including fields named after kg. Missing means kg. */
  unit?: Unit;
  weights?: number[];
  barKg?: number;
  tempo?: Tempo;
  /** The sizes to load each side with. Missing means all the usual ones. */
  plates?: number[];
  technique?: string[];
  why?: string;
}

export interface Warmup {
  weightKg: number;
  reps: number;
  note?: string;
  startedAt?: string;
  at?: string;
}

export interface SetResult {
  weightKg?: number;
  reps?: number;
  seconds?: number;
  rir?: number;
  bpm?: number;
  /** When the set ended. By hand, that is when it was rated. */
  at?: string;
  /** When the first rep began. Only the pacer sets it, so it shows that the times are exact. */
  startedAt?: string;
}

export interface Exercise extends Equipment {
  id: string;
  name: string;
  muscle: string;
  loadMode: LoadMode;
  progressMode: string;
  weightKg: number;
  sets: number;
  /** What sets goes back to after a rough day took one off. */
  planSets?: number;
  /** Someone added it in the app. */
  own?: boolean;
  /** A workout edited in the app needed more sets than the plan had. */
  raised?: boolean;
  minSets: number;
  repMin: number;
  repMax: number;
  durationSec?: number;
  increment: number;
  restSec: number;
  cue: string;
  note?: string;
}

export interface Slot {
  exerciseId: string;
  sets?: number;
  warmups?: Warmup[];
}

export type LiftKind = "machine" | "bar" | "plates" | "bodyweight" | "hold";

/** A lift someone adds. The weight is for one side with a bar or plates. */
export interface NewLift {
  name: string;
  muscle: string;
  kind: LiftKind;
  weight: number;
  repMin: number;
  repMax: number;
  seconds: number;
}

export interface DayPlan {
  id: string;
  title: string;
  detail: string;
  minutes: string;
  slots: Slot[];
  /** Done at home on any day, so it is not part of the gym week. */
  home?: boolean;
}

/** What can be chosen about a workout. Weekdays are in lower case, in the order of the week. */
export interface Workout {
  title: string;
  weekdays: string[];
  slots: { exerciseId: string; sets: number }[];
}

export interface WeekSlot {
  weekday: string;
  title: string;
  detail: string;
  kind: string;
  /** The workouts for a gym day. */
  dayIds?: string[];
}

/** What someone chose for themselves. Weekdays are in lower case. */
export interface Setup {
  /** Missing means kg. */
  unit?: Unit;
  gymDays: string[];
  plates: number[];
}

export interface Programme {
  setup?: Setup;
  goal: string;
  updated: string;
  week: WeekSlot[];
  exercises: Exercise[];
  days: DayPlan[];
}

export interface SessionExercise extends Equipment {
  /** Nobody has found the right weight yet. */
  finding?: boolean;
  /** Someone added it, so its stack is not known. */
  own?: boolean;
  exerciseId: string;
  name: string;
  muscle: string;
  loadMode: LoadMode;
  progressMode: string;
  cue?: string;
  note?: string;
  increment: number;
  restSec?: number;
  restMin?: number;
  restMax?: number;
  sets: number;
  minSets: number;
  repMin: number;
  repMax: number;
  durationSec?: number;
  baselineWeight: number;
  warmups?: Warmup[];
  status: string;
  swaps?: SwapOption[];
  lastSummary?: string;
  targetReps?: number;
  feedback?: string;
  actualWarmups?: Warmup[];
  actualSets?: SetResult[];
  adjustment?: string;
}

export interface Session {
  /** Missing means kg. */
  unit?: Unit;
  id: string;
  dayId: string;
  title: string;
  detail?: string;
  date: string;
  dateLabel?: string;
  kind: string;
  status: string;
  roughDay: boolean;
  notes?: string;
  queue: SessionExercise[];
  heart?: HeartSummary;
}

export interface HeartSummary {
  readings: number;
  average?: number;
  peak?: number;
  minutes?: number;
  kcal?: number;
  restingBpm?: number;
  sleepMin?: number;
  bodyKg?: number;
  /** The usual drop in heart rate during a rest. */
  recovery?: number;
  syncedAt: string;
}

export interface SetHeart {
  peak: number;
  low: number;
}

export interface ExerciseHeart {
  exerciseId: string;
  from: number;
  to: number;
  average: number;
  peak: number;
  sets?: SetHeart[];
}

/** Times are Unix seconds. Each beat is a time, then beats a minute. */
export interface HeartDetail {
  start: number;
  beats: [number, number][];
  exercises: ExerciseHeart[];
}

/** Something that was different from usual, and how much it is likely to matter. */
export interface Finding {
  text: string;
  meaning: string;
  weight: string;
}

/** What a finished workout means, from how it felt and what was measured. */
export interface Debrief {
  headline: string;
  text: string;
  /** The findings are reasons the session was hard, not just differences. */
  explains: boolean;
  findings: Finding[];
  progress: string[];
  /** The watch readings have not arrived yet. */
  waiting: boolean;
}

/** Without from and to, only the date is known. */
export interface HeartSession {
  id: string;
  title: string;
  date: string;
  from?: number;
  to?: number;
  heart?: HeartSummary;
}

export interface HeartStatus {
  key: string;
  sessions: HeartSession[];
}

export interface Readings {
  times: string;
  values: string;
}

export interface SyncedWorkout {
  start: string;
  end: string;
  type: string;
  kcal: number;
}

export interface HeartSync {
  sessionId: string;
  heart: Readings;
  resting: Readings;
  weight: Readings;
  sleep: { start: string; end: string }[];
  workouts: SyncedWorkout[];
}

/** One run in words. Start is in Unix seconds. */
export interface RunLine {
  start: number;
  date: string;
  text: string;
}

export interface ExportedRun {
  start: string;
  end: string;
  metres: number;
  /** Without any pauses. */
  seconds: number;
}

export interface HeartSynced {
  message: string;
  matched: number;
}

export interface LastLog {
  date: string;
  dateLabel?: string;
  summary: string;
  effort?: string;
}

/** One gym day of the week. */
export interface GymDay {
  /** The weekday it is planned for. */
  id: string;
  title: string;
  /** The workouts to pick from. */
  dayIds: string[];
  /** The one that suits this week, when one is clearly better. */
  best?: string;
  state: "done" | "missed" | "today" | "next" | "passed";
  /** The date it was done this week. */
  doneOn?: string;
}

export interface Overview {
  today: string;
  weekday: string;
  suggestion: string;
  focus: string;
  /** Missing when the plan has no gym days. */
  gym?: GymDay[] | null;
  programme: Programme;
  /** True for a new log. */
  needsSetup?: boolean;
  activeSession?: Session;
  recent: Session[];
  last: Record<string, LastLog>;
  /** The last run, with the best time and the direction. Missing until there is one. */
  run?: RunLine;
}

export interface SaveBody {
  warmups: Warmup[];
  sets: SetResult[];
  feedback: string;
}
