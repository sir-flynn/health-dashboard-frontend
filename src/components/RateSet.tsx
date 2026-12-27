import { useState } from "react";
import type { Rest } from "../lib/rest";
import { useClock } from "../lib/useClock";
import type { SessionExercise, SetResult } from "../types";
import { ReservePicker } from "./ReservePicker";
import { RestReadout } from "./RestReadout";
import { SetControls } from "./SetControls";

/** Straight after a set. The rest is already counting, so there is no rush to answer. */
export function RateSet({
  exercise,
  set,
  rest,
  timeLeft,
  onChange,
  onRate,
  onAgain,
}: {
  exercise: SessionExercise;
  set: SetResult;
  rest: Rest | null;
  timeLeft: (resting: number) => number;
  onChange: (patch: SetResult) => void;
  onRate: (rir: number) => void;
  onAgain: () => void;
}) {
  const [now, setNow] = useState(Date.now);
  useClock(false, setNow);
  return (
    <>
      {rest ? <RestReadout rest={rest} now={now} timeLeft={timeLeft} /> : null}
      <div className="rate">
        <h2>How was that?</h2>
        <p className="quiet">Change these if you did something different.</p>
        <SetControls exercise={exercise} value={set} onChange={onChange} />
        <ReservePicker value={set.rir} timed={exercise.loadMode === "seconds"} onPick={onRate} />
      </div>
      <button type="button" className="ghost" onClick={onAgain}>
        Do this set again
      </button>
    </>
  );
}
