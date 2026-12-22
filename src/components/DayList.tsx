import { exerciseRange, unitOf, warmupLine, weightLabel } from "../lib/format";
import { setsNow } from "../lib/slots";
import type { DayPlan, Exercise } from "../types";

/** What is in one workout, and the button to start it. */
export function DayList({
  plan,
  exercises,
  busy,
  onStart,
}: {
  plan: DayPlan;
  exercises: Map<string, Exercise>;
  busy: boolean;
  onStart: () => void;
}) {
  return (
    <div>
      {plan.minutes ? <p className="slot-sub">{plan.minutes}</p> : null}
      <ol className="slots">
        {plan.slots.map((slot) => {
          const ex = exercises.get(slot.exerciseId);
          if (!ex) return null;
          const sets = setsNow(slot, ex);
          return (
            <li key={slot.exerciseId} className="slot-row">
              <div className="slot-main">
                <strong>{ex.name}</strong>
                <span>{exerciseRange({ ...ex, sets })}</span>
                {slot.warmups?.length ? <span className="slot-sub">Warm-up {warmupLine(slot.warmups, unitOf(ex))}</span> : null}
              </div>
              <b className="slot-weight">{weightLabel(ex, ex.weightKg, ex.durationSec)}</b>
            </li>
          );
        })}
      </ol>
      <button className="primary" disabled={busy} onClick={onStart}>
        Start {plan.title}
      </button>
    </div>
  );
}
