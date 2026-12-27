import { useRef, useState } from "react";
import { clearDraft } from "../lib/draft";
import { restAfter, restLeft, WARMUP_REST, type Rest } from "../lib/rest";
import { unlockAudio } from "../lib/signals";
import { nextStep, stepName, type Step } from "../lib/steps";
import { useSetLog } from "../lib/useSetLog";
import { useSwipe } from "../lib/useSwipe";
import type { SaveBody, SessionExercise } from "../types";
import { AboutLift } from "./AboutLift";
import { FormTips } from "./FormTips";
import { NoteField } from "./NoteField";
import { SetRow } from "./SetRow";
import { SetScreen } from "./SetScreen";
import { StackWeights } from "./StackWeights";
import { SwapPicker } from "./SwapPicker";
import { Target } from "./Target";
import { WarmupList } from "./WarmupList";

const MAX_SETS = 12;

export function ExercisePane({
  sessionId,
  exercise,
  upNext,
  position,
  busy,
  error,
  canSkip,
  rest,
  onSave,
  onSkip,
  onSwap,
  onStack,
  onRest,
  onAdjustRest,
}: {
  sessionId: string;
  exercise: SessionExercise;
  upNext: { heading: string; name: string; detail: string; later: string };
  position: string;
  busy: boolean;
  error: string;
  canSkip: boolean;
  rest: Rest | null;
  onSave: (body: SaveBody) => Promise<boolean>;
  onSkip: () => Promise<void>;
  onSwap: (toId: string) => Promise<void>;
  onStack: (weights: number[]) => Promise<SessionExercise | undefined>;
  onRest: (rest: Rest | null) => void;
  onAdjustRest: (delta: number) => void;
}) {
  const { log, setFeedback, patchSet, refit, patchWarmup, countWarmup, addSet, removeSet } = useSetLog(sessionId, exercise);
  const [picked, setPicked] = useState<number | null>(null);
  const [doing, setDoing] = useState(false);
  const [skipWarmups, setSkipWarmups] = useState(false);
  const [missing, setMissing] = useState(false);
  const wrapUp = useRef<HTMLDivElement>(null);
  const { warmups, warmed, sets, feedback } = log;

  const nextSet = sets.findIndex((set) => set.rir === undefined);
  const open = picked ?? nextSet;
  const shown = sets[open === -1 ? sets.length - 1 : open];
  const step = exercise.tempo || exercise.loadMode === "seconds" ? nextStep(log, skipWarmups) : null;
  const swipe = useSwipe({ onLeft: () => void save(), onRight: canSkip ? () => void onSkip() : undefined });

  function rate(index: number, rir: number) {
    unlockAudio();
    const { rir: before, at } = sets[index];
    if (before === undefined) restFor(index, rir);
    patchSet(index, { rir, at: at ?? new Date().toISOString() });
    setPicked(null);
    setMissing(false);
    if (doing && sets.every((set, i) => i === index || set.rir !== undefined)) finishLift();
  }

  /** The rest is already running after a paced set, unless the app was closed in between. */
  function restFor(index: number, rir: number) {
    const { at } = sets[index];
    const seconds = restAfter(exercise, { ...sets[index], rir }, sets[index - 1]);
    if (at && rest) {
      onAdjustRest(seconds - restAfter(exercise));
      return;
    }
    const next = { startedAt: at ? Date.parse(at) : Date.now(), seconds };
    if (restLeft(next, Date.now()) > 0) onRest(next);
  }

  /** The rest starts the moment the set ends, before anything is typed or tapped. */
  function finishSet({ kind, index }: Step, amount: number, startedAt: number, endedAt: number) {
    const times = { startedAt: new Date(startedAt).toISOString(), at: new Date(endedAt).toISOString() };
    if (kind === "warmup") {
      patchWarmup(index, { reps: amount, ...times });
      warmupDone(endedAt);
      return;
    }
    patchSet(index, { ...(exercise.loadMode === "seconds" ? { seconds: amount } : { reps: amount }), ...times });
    onRest({ startedAt: endedAt, seconds: restAfter(exercise) });
  }

  function warmupDone(endedAt: number) {
    onRest({ startedAt: endedAt, seconds: WARMUP_REST });
    countWarmup();
  }

  function finishLift() {
    setDoing(false);
    wrapUp.current?.scrollIntoView({ block: "center" });
  }

  async function saveStack(weights: number[]) {
    const saved = await onStack(weights);
    if (saved) refit(saved);
  }

  async function save() {
    if (nextSet !== -1) {
      setPicked(nextSet);
      setMissing(true);
      return;
    }
    const saved = await onSave({ warmups: warmups.slice(0, warmed), sets, feedback });
    if (saved) clearDraft(sessionId, exercise.exerciseId);
  }

  return (
    <div ref={swipe.ref} className="sheet" {...swipe.handlers}>
      {swipe.hint ? <p className="swipe-hint">{swipe.hint === "left" ? "Next" : "Skip"}</p> : null}
      <h1>{exercise.name}</h1>
      <p className="where">
        Lift {position}, {exercise.muscle.toLowerCase()}
      </p>
      <Target exercise={exercise} set={shown} />
      {exercise.finding && exercise.status !== "done" ? (
        <p className="suggestion">First time on this lift. Start light. The app changes the weight after each set, until you finish with 1 to 3 reps left.</p>
      ) : null}
      {exercise.cue ? <p className="cue">{exercise.cue}</p> : null}
      <FormTips technique={exercise.technique} />
      {exercise.swaps && exercise.status !== "done" ? (
        <SwapPicker options={exercise.swaps} current={exercise.exerciseId} busy={busy} onSwap={(id) => void onSwap(id)} />
      ) : null}
      {step ? (
        <button
          type="button"
          className="primary begin"
          onClick={() => {
            unlockAudio();
            setDoing(true);
          }}
        >
          {step.kind === "rate" ? `Rate set ${step.index + 1}` : `Go to ${stepName(step, log).toLowerCase()}`}
        </button>
      ) : null}

      {warmups.length ? (
        <WarmupList
          exercise={exercise}
          warmups={warmups}
          done={warmed}
          onChange={patchWarmup}
          onDone={() => {
            unlockAudio();
            const now = Date.now();
            patchWarmup(warmed, { at: new Date(now).toISOString() });
            warmupDone(now);
          }}
        />
      ) : null}

      <section>
        <h2>Working sets</h2>
        <ol className="sets">
          {sets.map((set, index) => (
            <SetRow
              key={index}
              exercise={exercise}
              set={set}
              index={index}
              open={index === open}
              onOpen={() => setPicked(index)}
              onChange={(patch) => patchSet(index, patch)}
              onRate={(rir) => rate(index, rir)}
              onRemove={sets.length > 1 ? () => { removeSet(index); setPicked(null); } : undefined}
            />
          ))}
        </ol>
        {missing ? <p className="error">Say how much you had left on set {open + 1}, or remove it.</p> : null}
        {sets.length < MAX_SETS ? (
          <button type="button" className="ghost" onClick={() => { addSet(); setPicked(null); }}>
            Add a set
          </button>
        ) : null}
      </section>

      {exercise.loadMode === "kg" && (exercise.weights?.length || exercise.finding || exercise.own) && exercise.status !== "done" ? (
        <StackWeights exercise={exercise} busy={busy} onSave={(weights) => void saveStack(weights)} />
      ) : null}
      <AboutLift exercise={exercise} />
      <div ref={wrapUp}>
        <NoteField
          label="Note on this exercise"
          hint="How it felt, or what to change"
          value={feedback}
          onChange={setFeedback}
        />
      </div>

      {error ? <p className="error">{error}</p> : null}

      <footer className="dock">
        <p className="quiet">{upNext.heading}</p>
        <p className="up-name">{upNext.name}</p>
        {upNext.detail ? <p className="quiet">{upNext.detail}</p> : null}
        {upNext.later ? <p className="quiet">Later: {upNext.later}</p> : null}
        <div className="dock-actions">
          {canSkip ? (
            <button className="ghost" type="button" disabled={busy} onClick={() => void onSkip()}>
              Skip
            </button>
          ) : null}
          <button className="primary" type="button" disabled={busy} onClick={() => void save()}>
            {busy ? "Saving" : "Next"}
          </button>
        </div>
      </footer>

      {doing && step ? (
        <SetScreen
          exercise={exercise}
          log={log}
          step={step}
          skipWarmups={skipWarmups}
          rest={rest}
          onChange={(patch) => (step.kind === "warmup" ? patchWarmup(step.index, patch) : patchSet(step.index, patch))}
          onRest={onRest}
          onAdjust={onAdjustRest}
          onDone={(amount, startedAt, endedAt) => finishSet(step, amount, startedAt, endedAt)}
          onRate={(rir) => rate(step.index, rir)}
          onNote={setFeedback}
          onSkipWarmups={() => setSkipWarmups(true)}
          onClose={() => setDoing(false)}
        />
      ) : null}
    </div>
  );
}
