import { useState } from "react";
import { capitalize } from "../lib/format";
import type { Overview } from "../types";
import { GymDayBlock } from "./GymDayBlock";

/** The gym days of the week. Any of them can be started on any day. The suggested one comes first. */
export function DayPicker({ data, busy, onStart }: { data: Overview; busy: boolean; onStart: (dayId: string) => void }) {
  const { programme, focus } = data;
  const [open, setOpen] = useState<string | null>(focus);
  const exercises = new Map(programme.exercises.map((ex) => [ex.id, ex]));
  const days = [...(data.gym ?? [])].sort((a, b) => Number(b.id === focus) - Number(a.id === focus));
  if (!days.length) return null;

  return (
    <section className="days">
      <h2>Choose a workout</h2>
      <p className="quiet">Do any of these on any day.</p>
      {days.map((day) => (
        <GymDayBlock
          key={day.id}
          name={capitalize(day.id)}
          day={day}
          plans={programme.days.filter(({ id }) => day.dayIds.includes(id))}
          exercises={exercises}
          suggested={day.id === focus}
          open={open === day.id}
          busy={busy}
          onToggle={() => setOpen(open === day.id ? null : day.id)}
          onStart={onStart}
        />
      ))}
    </section>
  );
}
