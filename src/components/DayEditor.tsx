import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { capitalize } from "../lib/format";
import { addSlot, moveSlot, planned, type PlannedSlot } from "../lib/slots";
import type { DayPlan, NewLift, Programme, Workout } from "../types";
import { Choices } from "./Choices";
import { LiftPicker } from "./LiftPicker";
import { NewLiftForm } from "./NewLiftForm";
import { RemoveWorkout } from "./RemoveWorkout";
import { SlotEditor } from "./SlotEditor";

/** One workout: its name, its days and its lifts. Nothing is kept until it is saved, except a new lift. */
export function DayEditor({ day, programme, open }: { day: DayPlan; programme: Programme; open: boolean }) {
  const navigate = useNavigate();
  const { week } = programme;
  const [lifts, setLifts] = useState(programme.exercises);
  const from: Workout = {
    title: day.title,
    weekdays: week.filter((slot) => slot.dayIds?.includes(day.id)).map((slot) => slot.weekday),
    slots: planned(day.slots, programme.exercises),
  };
  const [draft, setDraft] = useState(from);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const byId = new Map(lifts.map((lift) => [lift.id, lift]));
  const { slots } = draft;
  const changed = JSON.stringify(draft) !== JSON.stringify(from);
  const setSlots = (next: PlannedSlot[]) => setDraft({ ...draft, slots: next });

  async function run(work: () => Promise<void>): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      await work();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not save.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const create = (lift: NewLift) =>
    run(async () => {
      const plan = await api.addLift(lift);
      const added = plan.exercises[plan.exercises.length - 1]; // A new lift always goes last.
      setLifts(plan.exercises);
      setDraft((current) => ({ ...current, slots: addSlot(current.slots, added) }));
    });

  const finish = (work: () => Promise<Programme>) =>
    void run(async () => {
      await work();
      navigate("/plan", { replace: true });
    });

  return (
    <main className="shell">
      <header className="topbar">
        <button className="text" onClick={() => navigate("/plan")}>{changed ? "Leave without saving" : "Close"}</button>
      </header>
      <h1>{day.title || "New workout"}</h1>
      {open ? <p className="suggestion">This workout is open now. Changes start from the next one.</p> : null}
      <div className="note">
        <label htmlFor="workout-name">Name</label>
        <input id="workout-name" className="line-input" maxLength={40} autoComplete="off" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
      </div>
      {day.home ? null : (
        <section>
          <h2>Which days?</h2>
          <p className="quiet">With two workouts on a day, you pick one when you get there.</p>
          <Choices
            label="Days"
            options={week.map(({ weekday }) => ({ value: weekday, text: capitalize(weekday).slice(0, 3) }))}
            picked={draft.weekdays}
            onChange={(picked) => setDraft({ ...draft, weekdays: week.map((slot) => slot.weekday).filter((weekday) => picked.includes(weekday)) })}
          />
          {draft.weekdays.length ? null : <p className="quiet">Without a day, it stays here but is not on the home page.</p>}
        </section>
      )}
      <h2>Lifts</h2>
      <ol className="slots">
        {slots.map((slot, index) => (
          <SlotEditor
            key={slot.exerciseId}
            name={byId.get(slot.exerciseId)?.name ?? "Unknown lift"}
            sets={slot.sets}
            first={index === 0}
            last={index === slots.length - 1}
            onSets={(sets) => setSlots(slots.map((other) => (other === slot ? { ...slot, sets } : other)))}
            onMove={(by) => setSlots(moveSlot(slots, index, by))}
            onRemove={() => setSlots(slots.filter((other) => other !== slot))}
          />
        ))}
      </ol>
      {slots.length ? null : <p className="quiet">Add at least one lift.</p>}
      <LiftPicker lifts={lifts.filter((lift) => !slots.some((slot) => slot.exerciseId === lift.id))} onPick={(lift) => setSlots(addSlot(slots, lift))} />
      <NewLiftForm unit={programme.setup?.unit ?? "kg"} busy={busy} onAdd={create} />
      {error ? <p className="error">{error}</p> : null}
      <button
        className="primary"
        disabled={busy || !changed || !slots.length || !draft.title.trim()}
        onClick={() => finish(() => (day.id ? api.saveDay(day.id, from, draft) : api.addDay(draft)))}
      >
        Save this workout
      </button>
      {day.id ? <RemoveWorkout busy={busy} onRemove={() => finish(() => api.removeDay(day.id, from))} /> : null}
    </main>
  );
}
