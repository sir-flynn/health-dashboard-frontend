import { useParams } from "react-router-dom";
import { DayEditor } from "../components/DayEditor";
import { Problem } from "../components/Problem";
import { useOverview } from "../lib/useOverview";
import type { DayPlan } from "../types";

const BLANK: DayPlan = { id: "", title: "", detail: "", minutes: "", slots: [] };

/** One workout to change, or a new one when there is no id. */
export function PlanDay() {
  const { id } = useParams();
  const { data, error, load } = useOverview();
  if (!data) return <Problem error={error} loading="Loading the workout" onRetry={load} />;
  const day = id ? data.programme.days.find((item) => item.id === id) : BLANK;
  if (!day) return <Problem error="That workout is not in your plan." loading="" onRetry={load} />;
  return <DayEditor day={day} programme={data.programme} open={Boolean(id) && data.activeSession?.dayId === id} />;
}
