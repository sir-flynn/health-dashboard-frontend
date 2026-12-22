import { useState } from "react";
import type { LiftKind, NewLift, Unit } from "../types";
import { Choices } from "./Choices";
import { Stepper } from "./Stepper";

const MUSCLES = ["Quads", "Hamstrings", "Calves", "Back", "Chest", "Shoulders", "Biceps", "Triceps", "Core"];
const KINDS: { value: LiftKind; text: string; weight?: string }[] = [
  { value: "machine", text: "Stack or dumbbells", weight: "" },
  { value: "bar", text: "Barbell", weight: "/side" },
  { value: "plates", text: "Plate machine", weight: "/side" },
  { value: "bodyweight", text: "Bodyweight" },
  { value: "hold", text: "Timed hold" },
];
const STEP = { kg: 2.5, lb: 5 };
const EMPTY = { name: "", muscle: "", repMin: 8, repMax: 12, seconds: 30 };

/** Adds a lift the plan does not have. The first workout with it finds the right weight. */
export function NewLiftForm({ unit, busy, onAdd }: { unit: Unit; busy: boolean; onAdd: (lift: NewLift) => Promise<boolean> }) {
  const blank = (): NewLift => ({ ...EMPTY, kind: "machine", weight: STEP[unit] * 2 });
  const [lift, setLift] = useState(blank);
  const patch = (change: Partial<NewLift>) => setLift((current) => ({ ...current, ...change }));
  const per = KINDS.find(({ value }) => value === lift.kind)?.weight;
  const reps = (value: number) => Math.min(30, Math.max(1, Math.round(value)));

  return (
    <details>
      <summary>Make your own lift</summary>
      <div className="note">
        <label htmlFor="lift-name">Name</label>
        <input id="lift-name" className="line-input" maxLength={40} autoComplete="off" value={lift.name} onChange={(event) => patch({ name: event.target.value })} />
      </div>
      <h2>Main muscle</h2>
      <Choices label="Main muscle" options={MUSCLES.map((value) => ({ value, text: value }))} picked={[lift.muscle]} onChange={(picked) => patch({ muscle: picked[picked.length - 1] })} />
      <h2>What do you use?</h2>
      <Choices label="Kind of lift" options={KINDS} picked={[lift.kind]} onChange={(picked) => picked.length && patch({ kind: picked[picked.length - 1] })} />
      {per === undefined ? null : (
        <>
          <p>Pick a light weight to start with. The first workout finds the right one.</p>
          <Stepper label={unit + per} value={lift.weight} onStep={(direction) => Math.max(0, lift.weight + direction * STEP[unit])} onChange={(weight) => patch({ weight })} />
        </>
      )}
      {lift.kind === "hold" ? (
        <Stepper label="sec" value={lift.seconds} max={300} onStep={(direction) => Math.max(5, lift.seconds + direction * 5)} onChange={(seconds) => patch({ seconds: Math.max(5, Math.round(seconds)) })} />
      ) : (
        <div className="set-controls">
          <Stepper label="min reps" value={lift.repMin} max={30} onStep={(direction) => reps(lift.repMin + direction)} onChange={(value) => patch({ repMin: reps(value), repMax: Math.max(reps(value), lift.repMax) })} />
          <Stepper label="max reps" value={lift.repMax} max={30} onStep={(direction) => reps(lift.repMax + direction)} onChange={(value) => patch({ repMax: reps(value), repMin: Math.min(reps(value), lift.repMin) })} />
        </div>
      )}
      <p className="quiet">The lift is saved straight away. You can rename or remove it under Your workouts.</p>
      <button type="button" className="ghost" disabled={busy || !lift.name.trim() || !lift.muscle} onClick={async () => { if (await onAdd(lift)) setLift(blank()); }}>
        Add it to this workout
      </button>
    </details>
  );
}
