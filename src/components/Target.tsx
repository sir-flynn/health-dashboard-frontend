import { holdCourse, repCourse } from "../lib/course";
import { plateValue, rangeLabel } from "../lib/format";
import { clock } from "../lib/rest";
import { platesLabel, totalLabel } from "../lib/weights";
import type { SessionExercise, SetResult } from "../types";
import { Course } from "./Course";

/** Partway up the second rep, where the picture shows the most of the line. */
const MOMENT = 5.8;

/** What to load and what to aim for. It follows the set that is open. */
export function Target({ exercise, set }: { exercise: SessionExercise; set: SetResult }) {
  const perSide = exercise.loadMode === "per_side";
  const timed = exercise.loadMode === "seconds";
  const weight = set.weightKg ?? exercise.baselineWeight;
  const plate = plateValue({ ...exercise, baselineWeight: weight });
  // The aim comes from last time, so it only holds up to the planned weight.
  const aim = weight > exercise.baselineWeight + 0.05 ? exercise.repMin : exercise.targetReps;
  const counted = exercise.loadMode === "kg" || perSide || timed;
  return (
    <section className="target">
      <div className="hero">
        <Course course={exercise.tempo ? repCourse(exercise.tempo, Infinity) : holdCourse} now={MOMENT} across={0.76} />
        <p className={plate.value.length > 3 ? "hero-value is-long" : "hero-value"}>{plate.value}</p>
        <p className="hero-unit">{plate.unit}</p>
      </div>
      <p className="facts">
        <span>{rangeLabel(exercise.sets, exercise.repMin, exercise.repMax, exercise.loadMode, exercise.durationSec)}</span>
        {aim && !timed ? <strong>Aim for {aim} reps</strong> : null}
        {exercise.restSec ? <span>Rest {clock(exercise.restSec)}</span> : null}
      </p>
      {perSide ? (
        <>
          <p className="plates">{platesLabel(weight, exercise)}</p>
          <p className="quiet">{totalLabel(weight, exercise)}</p>
        </>
      ) : null}
      {exercise.lastSummary ? (
        <p className="quiet">
          Last time {exercise.lastSummary}
          {counted ? "" : " reps"}
        </p>
      ) : null}
    </section>
  );
}
