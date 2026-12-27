import { useState } from "react";
import type { Draft } from "../lib/draft";
import { weightLabel } from "../lib/format";
import { restLeft, type Rest } from "../lib/rest";
import { stepName, type Step } from "../lib/steps";
import { liftSeconds } from "../lib/timeLeft";
import { plannedAmount } from "../lib/useSetLog";
import type { SessionExercise, SetResult } from "../types";
import { FormTips } from "./FormTips";
import { GetReady } from "./GetReady";
import { RateSet } from "./RateSet";
import { Screen } from "./Screen";
import { SetControls } from "./SetControls";
import { SetNote } from "./SetNote";
import { SetRunner } from "./SetRunner";

interface Run {
  startAt: number;
  pocket: boolean;
  /** The rest that was running, in case the set does not happen. */
  rest: Rest | null;
}

/** One screen for the whole lift: get ready, do the set, say how it was, rest, and round again. */
export function SetScreen({
  exercise,
  log,
  step,
  skipWarmups,
  rest,
  onChange,
  onRest,
  onAdjust,
  onDone,
  onRate,
  onNote,
  onSkipWarmups,
  onClose,
}: {
  exercise: SessionExercise;
  log: Draft;
  step: Step;
  skipWarmups: boolean;
  rest: Rest | null;
  onChange: (patch: SetResult) => void;
  onRest: (rest: Rest | null) => void;
  onAdjust: (delta: number) => void;
  onDone: (amount: number, startedAt: number, endedAt: number) => void;
  onRate: (rir: number) => void;
  onNote: (note: string) => void;
  onSkipWarmups: () => void;
  onClose: () => void;
}) {
  const [run, setRun] = useState<Run | null>(null);
  /** What the set was going to be, for doing it again after stopping early. */
  const [aim, setAim] = useState<SetResult | null>(null);
  const [writing, setWriting] = useState(false);
  const timed = exercise.loadMode === "seconds";
  const now = step.kind === "warmup" ? log.warmups[step.index] : log.sets[step.index];
  const goal = (timed ? log.sets[step.index].seconds : now.reps) || 0;
  const load = exercise.loadMode === "kg" || exercise.loadMode === "per_side" ? `, ${weightLabel(exercise, now.weightKg || 0)}` : "";
  const name = stepName(step, log);
  const timeLeft = (resting: number) => liftSeconds(exercise, log, resting, skipWarmups);

  function begin(startAt: number, pocket: boolean) {
    setAim(timed ? { seconds: goal } : { reps: goal });
    setRun({ startAt, pocket, rest });
    setWriting(false);
    onRest(null); // Otherwise the rest alarm would sound in the middle of the set.
  }

  function cancel(before: Rest | null) {
    setRun(null);
    if (before) onRest({ ...before, rung: before.rung || restLeft(before, Date.now()) <= 0 });
  }

  return (
    <Screen title={exercise.name} detail={name + load} locked={run !== null} onClose={onClose}>
      {run ? (
        <SetRunner
          exercise={exercise}
          goal={goal}
          startAt={run.startAt}
          pocket={run.pocket}
          onUnlock={() => setRun({ ...run, pocket: false })}
          onDone={(amount, endedAt) => onDone(amount, run.startAt, endedAt)}
          onLeave={() => setRun(null)}
          onCancel={() => cancel(run.rest)}
        />
      ) : step.kind === "rate" ? (
        <RateSet exercise={exercise} set={log.sets[step.index]} rest={rest} timeLeft={timeLeft} onChange={onChange} onRate={onRate} onAgain={() => onChange({ at: undefined, ...(aim ?? plannedAmount(exercise)) })} />
      ) : (
        <GetReady
          key={name}
          exercise={exercise}
          goal={goal}
          name={step.kind === "warmup" ? "Warm-up" : `Set ${step.index + 1}`}
          rest={rest}
          onAdjust={onAdjust}
          onBegin={begin}
          writing={writing}
          onReady={() => setWriting(false)}
          timeLeft={timeLeft}
        >
          <SetControls exercise={exercise} value={now} onChange={onChange} />
          {step.kind === "warmup" ? (
            <button type="button" className="text" onClick={onSkipWarmups}>
              Skip the warm-up
            </button>
          ) : null}
        </GetReady>
      )}
      {run ? null : <SetNote value={log.feedback} open={writing} onOpen={() => setWriting(true)} onChange={onNote} />}
      {run ? null : <FormTips technique={exercise.technique} />}
    </Screen>
  );
}
