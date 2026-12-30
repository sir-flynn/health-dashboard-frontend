import { useState } from "react";
import { formatDate } from "../lib/format";
import type { Overview } from "../types";
import { DayList } from "./DayList";

/** Short workouts that need no gym. They can be done on any day, and do not count for the gym week. */
export function HomeWorkouts({ data, busy, onStart }: { data: Overview; busy: boolean; onStart: (dayId: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const { days, exercises } = data.programme;
  const plans = days.filter((day) => day.home);
  if (!plans.length) return null;
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));

  return (
    <section className="days">
      <h2>At home</h2>
      <p className="quiet">These do not count for your gym week.</p>
      {plans.map((plan) => {
        const last = plan.slots.map((slot) => data.last?.[slot.exerciseId]?.date ?? "").sort().at(-1);
        return (
          <article key={plan.id} className="day-block">
            <button className="day-toggle" aria-expanded={open === plan.id} onClick={() => setOpen(open === plan.id ? null : plan.id)}>
              <span>{plan.title}</span>
              <small>{last ? `Last done ${formatDate(last)}` : "Not done yet"}</small>
            </button>
            {open === plan.id ? (
              <div>
                {plan.detail ? <p className="slot-sub">{plan.detail}</p> : null}
                <DayList plan={plan} exercises={byId} busy={busy} onStart={() => onStart(plan.id)} />
              </div>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}
