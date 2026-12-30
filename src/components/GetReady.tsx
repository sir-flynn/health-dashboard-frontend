import { useMemo, useState, type ReactNode } from "react";
import { holdCourse, IN_VIEW, repCourse } from "../lib/course";
import { bottomTip, repSeconds } from "../lib/pacer";
import { clock, restEnd, restLeft, type Rest } from "../lib/rest";
import { canVibrate, unlockAudio, useSignals } from "../lib/signals";
import { useClock } from "../lib/useClock";
import type { SessionExercise } from "../types";
import { Course } from "./Course";
import { Readout } from "./Readout";
import { RestReadout } from "./RestReadout";
import { COUNT_IN } from "./SetRunner";
import { SignalToggles } from "./SignalToggles";

/** Time to put the phone away. */
const POCKET_LEAD = 12;
/** Coming back to the app with less than this left means the start was missed. */
const MISSED = 2;

/** The rest and the wait before a set. Say you are ready at any point, and the set starts as the rest ends. */
export function GetReady({
  exercise,
  goal,
  name,
  rest,
  onAdjust,
  onBegin,
  writing,
  onReady,
  timeLeft,
  children,
}: {
  exercise: SessionExercise;
  goal: number;
  name: string;
  rest: Rest | null;
  onAdjust: (delta: number) => void;
  onBegin: (startAt: number, pocket: boolean) => void;
  /** A set never starts by itself in the middle of a note. */
  writing: boolean;
  onReady: () => void;
  timeLeft: (resting: number) => number;
  children: ReactNode;
}) {
  const { tempo } = exercise;
  const [signals, setSignals] = useSignals();
  const [now, setNow] = useState(Date.now);
  const [ready, setReady] = useState(false);
  const left = rest ? restLeft(rest, now) : 0;
  const waiting = rest !== null && ready && !writing;
  const course = useMemo(() => (tempo ? repCourse(tempo, goal) : holdCourse), [tempo, goal]);

  useClock(false, (time) => {
    setNow(time);
    if (!rest || !ready) return;
    const seconds = restLeft(rest, time);
    if (seconds < MISSED || goal < 1 || writing) setReady(false);
    else if (seconds <= COUNT_IN) onBegin(restEnd(rest), false);
  });

  function sayReady() {
    unlockAudio();
    if (left > COUNT_IN) {
      setReady(true);
      onReady();
    } else startNow();
  }

  function startNow() {
    unlockAudio();
    onBegin(Date.now() + COUNT_IN * 1000, false);
  }

  function startInPocket() {
    unlockAudio();
    onBegin(Math.max(rest ? restEnd(rest) : 0, Date.now() + POCKET_LEAD * 1000), true);
  }

  return (
    <>
      {rest === null ? (
        <Readout value={tempo ? goal : clock(goal)} word={tempo ? "reps" : "Hold"} detail={tempo ? `${repSeconds(tempo)} seconds each` : "The line ends at your target"} />
      ) : (
        <RestReadout rest={rest} now={now} note={waiting ? `${name} starts at zero` : undefined} timeLeft={timeLeft} />
      )}
      {left > 0 ? (
        <div className="swap">
          <button type="button" onClick={() => onAdjust(-15)}>15 s less</button>
          <button type="button" onClick={() => onAdjust(15)}>15 s more</button>
        </div>
      ) : null}
      <Course course={course} now={IN_VIEW} end={tempo ? repSeconds(tempo) * goal : goal} boat={signals.boat} />
      {children}
      {tempo && !waiting ? <p className="quiet">{bottomTip(exercise)}</p> : null}
      {tempo?.topWord && signals.sound && !waiting ? <p className="quiet">{`When you hear the steady high note: ${tempo.topWord.toLowerCase()}. It stops when you lower.`}</p> : null}
      {waiting ? (
        <div className="row-actions">
          <button type="button" className="ghost" onClick={() => setReady(false)}>Not ready</button>
          <button type="button" className="primary" disabled={goal < 1} onClick={startNow}>Start now</button>
        </div>
      ) : (
        <button type="button" className="primary" disabled={goal < 1} onClick={sayReady}>
          {left > COUNT_IN ? "I'm ready" : "Start"}
        </button>
      )}
      <details>
        <summary>Pacer settings</summary>
        {tempo ? (
          <>
            <p>
              {canVibrate
                ? "Strong, quick buzzes to drive. Light, slow ones to lower. A long buzz when the set is done."
                : "The tone climbs as you drive and falls as you lower."}
            </p>
            <button type="button" className="ghost" disabled={goal < 1} onClick={startInPocket}>Start with the phone in my pocket</button>
          </>
        ) : null}
        <SignalToggles signals={signals} onChange={setSignals} />
      </details>
    </>
  );
}
