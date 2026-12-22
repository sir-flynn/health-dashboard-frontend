import { useState } from "react";
import { capitalize, weekdayOf } from "../lib/format";
import type { DayPlan, Exercise, GymDay } from "../types";
import { DayList } from "./DayList";

/** One gym day. With more than one workout to pick from, the one that suits this week is picked already. */
export function GymDayBlock({
  name,
  day,
  plans,
  exercises,
  suggested,
  open,
  busy,
  onToggle,
  onStart,
}: {
  name: string;
  day: GymDay;
  plans: DayPlan[];
  exercises: Map<string, Exercise>;
  suggested: boolean;
  open: boolean;
  busy: boolean;
  onToggle: () => void;
  onStart: (dayId: string) => void;
}) {
  const choice = plans.length > 1;
  const [picked, setPicked] = useState(choice ? day.best : plans[0]?.id);
  const plan = plans.find(({ id }) => id === picked);
  const tag = stateLabel(day);

  return (
    <article className={suggested ? "day-block is-focus" : "day-block"}>
      <button className="day-toggle" aria-expanded={open} onClick={onToggle}>
        <span>
          {name}
          {tag ? <em>{tag}</em> : null}
        </span>
        <small>{choice ? day.title : plan?.detail || plan?.title}</small>
      </button>
      {open ? (
        <div>
          {choice ? (
            <div className="row-actions">
              {plans.map(({ id, title }) => (
                <button key={id} className={picked === id ? "primary" : "ghost"} aria-pressed={picked === id} onClick={() => setPicked(id)}>
                  {title}
                </button>
              ))}
            </div>
          ) : null}
          {plan ? (
            <>
              {choice && plan.detail ? <p className="slot-sub">{plan.detail}</p> : null}
              <DayList plan={plan} exercises={exercises} busy={busy} onStart={() => onStart(plan.id)} />
            </>
          ) : (
            <p className="slot-sub">Pick one to see what is in it.</p>
          )}
        </div>
      ) : null}
    </article>
  );
}

function stateLabel({ state, doneOn }: GymDay): string {
  if (doneOn) return `Done ${capitalize(weekdayOf(doneOn))}`;
  if (state === "missed") return "Missed";
  return state === "today" ? "Today" : "";
}
