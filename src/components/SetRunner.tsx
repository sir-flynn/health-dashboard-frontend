import { useMemo, useRef, useState } from "react";
import { holdCourse, IN_VIEW, repCourse } from "../lib/course";
import { beatAt, phaseWord, repSeconds, type Beat, type PhaseName } from "../lib/pacer";
import { clock } from "../lib/rest";
import { alarm, buzz, phaseSound, tick, useSignals } from "../lib/signals";
import { useClock } from "../lib/useClock";
import type { SessionExercise } from "../types";
import { Course } from "./Course";
import { PocketLock } from "./PocketLock";
import { Readout } from "./Readout";

/** Seconds of ticking before the set. */
export const COUNT_IN = 5;
const LIFT_BUZZ = 55;
const LOWER_BUZZ = 25;
/** One long buzz, so it stands out from the strokes. */
const TOP_BUZZ = 200;
/** A longer gap than this between frames, in milliseconds, means the phone was locked or the app was left. */
const AWAY = 2000;
/** With Reduce Motion on, the picture of a hold moves once every few seconds. */
const STILL_STEP = 5;

/** Red to drive, pale to squeeze, dark to lower. */
const GLOW: Partial<Record<PhaseName, "red" | "pale">> = { lift: "red", top: "pale" };

/** Counts in, then paces the reps or times the hold. It ends by itself after the last rep. A hold runs until Stop. */
export function SetRunner({
  exercise,
  goal,
  startAt,
  pocket,
  onUnlock,
  onDone,
  onLeave,
  onCancel,
}: {
  exercise: SessionExercise;
  /** Reps, or seconds for a hold. */
  goal: number;
  /** When the first rep begins, in milliseconds. */
  startAt: number;
  pocket: boolean;
  onUnlock: () => void;
  onDone: (amount: number, endedAt: number) => void;
  /** After onDone, once the phone is out of the pocket. */
  onLeave: () => void;
  onCancel: () => void;
}) {
  const { tempo } = exercise;
  const topMoves = Boolean(tempo?.topWord);
  const [signals] = useSignals();
  const [elapsed, setElapsed] = useState(() => (Date.now() - startAt) / 1000);
  const [finished, setFinished] = useState(false);
  const last = useRef({ second: Number.NEGATIVE_INFINITY, phase: "", pulse: -1, rung: false, now: Date.now() });
  const end = tempo ? repSeconds(tempo) * goal : goal;
  const beat = tempo && elapsed >= 0 ? beatAt(tempo, elapsed) : null;

  useClock(true, (now) => {
    if (finished) return;
    const seen = last.current.now;
    if (now - seen > AWAY) {
      stopAt(seen);
      return;
    }
    last.current.now = now;
    const seconds = (now - startAt) / 1000;
    setElapsed(seconds);
    if (seconds < 0) {
      countIn(Math.floor(seconds));
    } else if (seconds < end) {
      if (tempo) signal(beatAt(tempo, seconds));
    } else {
      if (!last.current.rung) alarm(signals);
      last.current.rung = true;
      if (!tempo) return;
      finish(goal, startAt + end * 1000);
    }
  });

  /** In a pocket the lock stays on, so a stray touch cannot change the log. The rest has begun either way. */
  function finish(amount: number, endedAt: number) {
    setFinished(true);
    onDone(amount, endedAt);
    if (!pocket) onLeave();
  }

  /** Counts only what was done by then. */
  function stopAt(now: number) {
    const seconds = Math.max(0, (now - startAt) / 1000);
    const amount = tempo ? beatAt(tempo, seconds).rep : Math.floor(seconds);
    if (amount >= 1) finish(amount, now);
    else onCancel();
  }

  function countIn(second: number) {
    if (second !== last.current.second && second >= -COUNT_IN) tick(signals);
    last.current.second = second;
  }

  function signal(next: Beat) {
    const phase = `${next.rep}:${next.phase}`;
    if (phase !== last.current.phase && signals.sound) phaseSound(next.phase, next.seconds, topMoves);
    const pulse = next.rep * 100 + next.pulse;
    if (pulse !== last.current.pulse && signals.vibrate) {
      if (next.phase === "lift") buzz(LIFT_BUZZ);
      else if (next.phase === "top" && topMoves) buzz(TOP_BUZZ);
      else if (next.phase === "lower") buzz(LOWER_BUZZ);
    }
    last.current = { ...last.current, phase, pulse };
  }

  // With Reduce Motion on, the boat steps to the end of each phase instead of gliding.
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gliding = Math.max(IN_VIEW, elapsed);
  const stepped = beat ? gliding + beat.remaining - 0.01 : Math.max(0, Math.floor(elapsed / STILL_STEP) * STILL_STEP);
  const course = useMemo(() => (tempo ? repCourse(tempo, goal) : holdCourse), [tempo, goal]);
  const held = !tempo && elapsed >= goal;

  return (
    <>
      {elapsed < 0 ? (
        <Readout value={Math.ceil(-elapsed)} word="Get set" detail={tempo ? "Then follow the line" : "Get into position"} />
      ) : beat ? (
        <Readout value={Math.min(goal, beat.rep + 1)} word={phaseWord(beat.phase, exercise, beat.rep >= goal - 1)} detail={toGo(goal - beat.rep - 1)} />
      ) : (
        <Readout value={clock(elapsed)} word={held ? "Done" : "Hold"} detail={held ? "Past your target, stop when ready" : `${Math.ceil(goal - elapsed)} seconds to go`} />
      )}
      {pocket ? null : (
        <Course
          course={course}
          now={still ? stepped : gliding}
          end={end}
          boat={signals.boat}
          glow={signals.light ? (held ? "red" : beat ? GLOW[beat.phase] : undefined) : undefined}
        />
      )}
      <button type="button" className="primary" onClick={() => stopAt(Date.now())}>
        {elapsed < 0 ? "Not ready" : "Stop"}
      </button>
      {pocket ? <PocketLock finished={finished} onUnlock={finished ? onLeave : onUnlock} /> : null}
    </>
  );
}

function toGo(left: number): string {
  if (left <= 0) return "Last rep";
  return `${left} ${left === 1 ? "rep" : "reps"} to go`;
}
