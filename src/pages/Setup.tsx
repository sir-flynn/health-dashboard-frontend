import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError, api } from "../api";
import { Choices } from "../components/Choices";
import { capitalize } from "../lib/format";
import { PLATES } from "../lib/weights";
import type { Overview, Unit } from "../types";

const UNITS: { value: Unit; text: string }[] = [{ value: "kg", text: "kg" }, { value: "lb", text: "lb" }];

/** The gym days and plates. A new log opens here first, and it can be changed later. */
export function Setup() {
  const navigate = useNavigate();
  const [data, setData] = useState<Overview | null>(null);
  const [unit, setUnit] = useState<Unit>("kg");
  const [days, setDays] = useState<string[]>([]);
  const [plates, setPlates] = useState<number[]>(PLATES.kg);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setError("");
    try {
      const next = await api.overview();
      setData(next);
      setDays(next.programme.week.filter((slot) => slot.dayIds?.length).map((slot) => slot.weekday));
      const chosen = next.programme.setup;
      setUnit(chosen?.unit ?? "kg");
      setPlates(chosen?.plates ?? PLATES[chosen?.unit ?? "kg"]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setError(err instanceof Error ? err.message : "That did not load.");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (!data) {
    return (
      <main className="shell">
        <p className={error ? "error" : "suggestion"}>{error || "Loading your plan"}</p>
        {error ? <button className="primary" onClick={() => void load()}>Try again</button> : null}
      </main>
    );
  }

  const week = data.programme.week;
  const workouts = week.filter((slot) => slot.dayIds?.length);
  const chosen = week.map((slot) => slot.weekday).filter((day) => days.includes(day));
  const ready = chosen.length === workouts.length && plates.length > 0;

  // The numbers in a log all share one unit, so it is fixed by the first workout.
  const started = data.recent?.length > 0 || Boolean(data.activeSession);

  function pickUnit(next: Unit) {
    setUnit(next);
    setPlates(PLATES[next]);
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      await api.saveSetup({ unit, gymDays: chosen, plates }, workouts.map((slot) => slot.weekday));
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not save.");
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      {data.needsSetup ? null : (
        <header className="topbar">
          <button className="text" onClick={() => navigate("/")}>Close</button>
        </header>
      )}
      <h1>{data.needsSetup ? "Set up your plan" : "Gym days and plates"}</h1>
      <section>
        <h2>Which days do you train?</h2>
        <p className="quiet">Choose {workouts.length}. You can still do any workout on any day, and add or remove workouts afterwards.</p>
        <Choices
          label="Gym days"
          options={week.map((slot) => ({ value: slot.weekday, text: capitalize(slot.weekday).slice(0, 3) }))}
          picked={days}
          onChange={setDays}
        />
        <ul className="board">
          {workouts.map((slot, index) => (
            <li key={slot.weekday} className="board-row">
              <strong>{slot.title}</strong>
              <b>{chosen[index] ? capitalize(chosen[index]) : "Pick a day"}</b>
            </li>
          ))}
        </ul>
        {chosen.length > workouts.length ? <p className="error">That is {chosen.length} days. Take {chosen.length - workouts.length} off.</p> : null}
      </section>
      {started ? null : (
        <section>
          <h2>Kilograms or pounds?</h2>
          <p className="quiet">Use what is printed on the weights in your gym. You cannot change this after your first workout.</p>
          <Choices
            label="Unit"
            options={UNITS}
            picked={[unit]}
            onChange={(picked) => picked.length && pickUnit(picked[picked.length - 1])}
          />
        </section>
      )}
      <section>
        <h2>Which plates does your gym have?</h2>
        <p className="quiet">In {unit}. The app only suggests weights you can load.</p>
        <Choices label={`Plates in ${unit}`} options={PLATES[unit].map((size) => ({ value: size, text: String(size) }))} picked={plates} onChange={setPlates} />
      </section>
      <p className="quiet">This is a training log, not medical advice. Stop if something hurts.</p>
      {error ? <p className="error">{error}</p> : null}
      <button className="primary" disabled={!ready || busy} onClick={() => void save()}>
        Save
      </button>
    </main>
  );
}
