import { useNavigate } from "react-router-dom";
import { OwnLifts } from "../components/OwnLifts";
import { Problem } from "../components/Problem";
import { capitalize } from "../lib/format";
import { useOverview } from "../lib/useOverview";

/** Every workout in the plan, to pick one to change. */
export function Plan() {
  const navigate = useNavigate();
  const { data, error, load } = useOverview();
  if (!data) return <Problem error={error} loading="Loading your plan" onRetry={load} />;
  const { week, days, exercises } = data.programme;
  const names = new Map(exercises.map((ex) => [ex.id, ex.name]));
  return (
    <main className="shell">
      <header className="topbar">
        <button className="text" onClick={() => navigate("/")}>Close</button>
      </header>
      <h1>Your workouts</h1>
      <p className="suggestion">Pick one to change it.</p>
      <ul className="recent">
        {days.map((day) => {
          const weekdays = week.filter((slot) => slot.dayIds?.includes(day.id)).map((slot) => capitalize(slot.weekday));
          return (
            <li key={day.id}>
              <button onClick={() => navigate(`/plan/${day.id}`)}>
                <span>{day.home ? "At home" : weekdays.join(", ") || "Not in the week"}</span>
                <strong>{day.title}</strong>
                <small>{day.slots.map((slot) => names.get(slot.exerciseId)).join(", ")}</small>
              </button>
            </li>
          );
        })}
      </ul>
      <button className="primary" onClick={() => navigate("/plan/new")}>
        Add a workout
      </button>
      <OwnLifts lifts={exercises.filter((lift) => lift.own)} onChange={load} />
    </main>
  );
}
