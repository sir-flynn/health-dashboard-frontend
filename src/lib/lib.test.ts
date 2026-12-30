import assert from "node:assert/strict";
import { test } from "node:test";
import type { Exercise, SessionExercise, Tempo } from "../types.ts";
import { dots, dotTimes, heading, holdCourse, repCourse, trace } from "./course.ts";
import { beatAt, phaseWord, repSeconds } from "./pacer.ts";
import { clock, restAfter, restLeft, shiftRest } from "./rest.ts";
import { nextStep } from "./steps.ts";
import { aboutMinutes, liftSeconds } from "./timeLeft.ts";
import { nextTry, settle } from "./findWeight.ts";
import { addSlot, moveSlot, planned, setsNow } from "./slots.ts";
import { evenStack, platesLabel, readStack, stepWeight, totalLabel } from "./weights.ts";

const stack = [4.5, 11, 18, 25];
const tempo: Tempo = { first: "lift", lift: 1.5, top: 0.5, lower: 2.5, rest: 0.5 };

test("the stepper moves pin to pin and stops at the ends", () => {
  assert.equal(stepWeight(11, 1, 7, stack), 18);
  assert.equal(stepWeight(15, -1, 7, stack), 11);
  assert.equal(stepWeight(25, 1, 7, stack), 25);
  assert.equal(stepWeight(4.5, -1, 7, stack), 4.5);
  assert.equal(stepWeight(2.5, -1, 5), 0);
});

test("plates are named for each side", () => {
  assert.equal(platesLabel(22.5), "1 × 20 kg + 1 × 2.5 kg each side");
  assert.equal(platesLabel(40), "2 × 20 kg each side");
  assert.equal(platesLabel(30), "1 × 20 kg + 1 × 10 kg each side");
  assert.equal(platesLabel(25), "1 × 25 kg each side");
  assert.equal(platesLabel(17.5), "1 × 15 kg + 1 × 2.5 kg each side");
  assert.equal(platesLabel(18.75), "1 × 15 kg + 1 × 2.5 kg + 1 × 1.25 kg each side");
  assert.equal(platesLabel(100), "4 × 25 kg each side");
  assert.equal(platesLabel(0), "No plates");
  assert.match(platesLabel(21), /do not add up/);
  assert.equal(platesLabel(30, { plates: [20, 15] }), "2 × 15 kg each side");
  assert.equal(platesLabel(25, { plates: [20, 10, 5] }), "1 × 20 kg + 1 × 5 kg each side");
  assert.match(platesLabel(2.5, { plates: [20, 5] }), /do not add up/);
  assert.equal(platesLabel(70, { unit: "lb" }), "1 × 45 lb + 1 × 25 lb each side");
  assert.equal(platesLabel(35, { unit: "lb" }), "1 × 35 lb each side");
  assert.equal(totalLabel(45, { barKg: 45, unit: "lb" }), "135 lb in total with the 45 lb bar");
  assert.equal(totalLabel(17.5, { barKg: 20 }), "55 kg in total with the 20 kg bar");
});

test("the pacer follows the tempo", () => {
  assert.equal(repSeconds(tempo), 5);
  assert.equal(beatAt(tempo, 0).phase, "lift");
  assert.equal(beatAt(tempo, 1.6).phase, "top");
  assert.equal(beatAt(tempo, 2.1).phase, "lower");
  assert.equal(beatAt(tempo, 4.6).phase, "rest");
  assert.equal(beatAt(tempo, 5.1).rep, 1);
  assert.equal(beatAt({ ...tempo, first: "lower" }, 0).phase, "lower");
  assert.equal(beatAt({ ...tempo, rest: 0 }, 4.6).rep, 1);
});

test("a faster stroke buzzes faster", () => {
  const pulses = (from: number, to: number) => {
    const seen = new Set<number>();
    for (let t = from; t < to; t += 0.01) seen.add(beatAt(tempo, t).pulse);
    return seen.size / (to - from);
  };
  assert.ok(pulses(0, 1.5) > pulses(2, 4.5) * 1.4);
  assert.ok(pulses(0.5, 1) > pulses(0, 0.5));
});

test("rest bends around the last set but stays in range", () => {
  const exercise = { restSec: 120, restMin: 90, restMax: 180 } as SessionExercise;
  assert.equal(restAfter(exercise, { reps: 8, rir: 0 }), 150);
  assert.equal(restAfter(exercise, { reps: 8, rir: 2 }), 120);
  assert.equal(restAfter(exercise, { reps: 8, rir: 4 }), 105);
  assert.equal(restAfter({ ...exercise, restSec: 180 }, { reps: 8, rir: 0 }), 180);
  assert.equal(restAfter(exercise, { reps: 8, rir: 1 }, { reps: 9, rir: 2 }), 150);
  assert.equal(restAfter(exercise, { weightKg: 14, reps: 8, rir: 1 }, { weightKg: 18, reps: 9, rir: 2 }), 120);
  assert.equal(restAfter(exercise, { seconds: 45, rir: 1 }, { seconds: 50, rir: 1 }), 120);
  assert.equal(clock(125), "2:05");
});

test("the course climbs on the drive and rests level before and after the set", () => {
  const box = { width: 390, height: 400, boatX: 130 };
  const course = repCourse(tempo, 2);
  assert.equal(course(-1), 0);
  assert.equal(course(1.8), 1);
  assert.equal(course(99), 0);
  assert.ok(heading(course, 0.75, box) < 90);
  assert.ok(heading(course, 3, box) > 90);
  assert.equal(heading(holdCourse, 10, box), 90);
  assert.equal(repCourse({ ...tempo, first: "lower" }, 2)(-1), 1);
  assert.equal(trace(course, 12, 10, 11, box), "");
  assert.match(trace(course, 0, 1, 0, box), /^M130\.0 328\.0L/);
});

test("the dots are evenly spaced, fixed to the set, and stop at the end of it", () => {
  const box = { width: 390, height: 400, boatX: 130 };
  const course = repCourse(tempo, 2);
  const times = dotTimes(course, 10, box);
  assert.ok(times.every((seconds) => seconds < 10));
  const level = dotTimes(holdCourse, 10, box);
  assert.ok(Math.abs(level[5] - level[4] - 14 / 44) < 0.02);
  const first = (now: number) => Number(dots(times, course, 2, 9, now, box).match(/^M([\d.-]+)/)![1]);
  assert.ok(Math.abs(first(1) - first(1.5) - 22) < 0.2);
});

test("the rest follows the set, not the tap", () => {
  const rest = { startedAt: 1_000, seconds: 60, rung: true };
  assert.equal(restLeft(rest, 31_000), 30);
  assert.equal(shiftRest(rest, 15, 71_000).rung, false);
  assert.equal(shiftRest(rest, 15, 90_000).rung, true);
  assert.equal(shiftRest(rest, -90, 2_000).seconds, 0);
});

test("a lift goes from warm-ups to sets, and asks about each set before the next", () => {
  const warmups = [{ weightKg: 20, reps: 8 }];
  const log = { warmups, warmed: 0, sets: [{ reps: 8 }, { reps: 8 }], feedback: "" };
  const at = "2026-12-21T07:00:00Z";
  assert.deepEqual(nextStep(log), { kind: "warmup", index: 0 });
  assert.deepEqual(nextStep({ ...log, skipped: true }), { kind: "set", index: 0 });
  assert.deepEqual(nextStep({ ...log, warmed: 1 }), { kind: "set", index: 0 });
  assert.deepEqual(nextStep({ ...log, sets: [{ reps: 8, at }, { reps: 8 }] }), { kind: "rate", index: 0 });
  assert.deepEqual(nextStep({ ...log, sets: [{ reps: 8, at, rir: 2 }, { reps: 8 }] }), { kind: "set", index: 1 });
  assert.equal(nextStep({ ...log, sets: [{ reps: 8, rir: 2 }] }), null);
});

test("you hover between reps and set the weight down after the last", () => {
  const press = { tempo, weights: stack, loadMode: "kg" } as SessionExercise;
  assert.equal(phaseWord("rest", press, false), "Hover");
  assert.equal(phaseWord("rest", press, true), "Set down");
  assert.equal(phaseWord("rest", { ...press, weights: undefined }, false), "Pause");
  assert.equal(phaseWord("rest", { ...press, loadMode: "bodyweight" }, true), "Done");
  // Here the bottom comes before the drive, so the last rep is not over yet.
  assert.equal(phaseWord("rest", { ...press, weights: undefined, tempo: { ...tempo, first: "lower" } }, true), "Pause");
});

test("a lift can name its own move at the top", () => {
  const raise = { tempo: { ...tempo, topWord: "Curl up" }, loadMode: "bodyweight" } as SessionExercise;
  assert.equal(phaseWord("top", raise, false), "Curl up");
  assert.equal(phaseWord("top", raise, true), "Curl up");
  assert.equal(phaseWord("top", { ...raise, tempo }, false), "Squeeze");
  const jaw = { ...raise, tempo: { ...tempo, liftWord: "Open", lowerWord: "Close" } } as SessionExercise;
  assert.deepEqual((["lift", "top", "lower", "rest"] as const).map((phase) => phaseWord(phase, jaw, false)), ["Open", "Squeeze", "Close", "Pause"]);
});

test("the first workout moves the weight until a few reps are left", () => {
  const press = { loadMode: "kg", repMin: 8, repMax: 10, increment: 7, weights: [11, 18, 25, 32, 39, 45, 52] } as SessionExercise;
  const bar = { loadMode: "per_side", repMin: 8, repMax: 10, increment: 2.5, barKg: 20 } as SessionExercise;
  const after = (exercise: SessionExercise, weightKg: number, reps: number, rir: number) => nextTry(exercise, { weightKg, reps, rir }).weightKg;
  assert.equal(after(press, 39, 8, 4), 45);
  assert.equal(after(press, 11, 10, 4), 18);
  assert.deepEqual(nextTry(press, { weightKg: 11, reps: 8, rir: 4 }), { weightKg: 11, reps: 10 });
  assert.deepEqual(nextTry({ ...bar, increment: 20 }, { weightKg: 0, reps: 8, rir: 4 }), { weightKg: 0, reps: 10 });
  assert.equal(after({ ...press, weights: undefined, increment: 2.5 }, 2.5, 3, 0), 2.5);
  assert.equal(after(press, 52, 8, 4), 52);
  assert.equal(after(press, 60, 8, 4), 52);
  assert.equal(after(press, 39, 8, 2), 39);
  assert.equal(after(press, 39, 5, 0), 32);
  assert.equal(after(press, 11, 2, 0), 11);
  assert.equal(after(bar, 5, 8, 4), 7.5);
  assert.equal(after(bar, 20, 12, 4), 27.5);
  assert.equal(after(bar, 0, 3, 0), 0);
});

test("a stack can be typed or filled in", () => {
  assert.deepEqual(readStack("5, 12.5 20;30\n"), [5, 12.5, 20, 30]);
  assert.equal(readStack("5, 5"), null);
  assert.equal(readStack("5, x"), null);
  assert.equal(readStack("5"), null);
  assert.deepEqual(evenStack(5, 7.5, 27.5), [5, 12.5, 20, 27.5]);
  assert.equal(evenStack(1, 0.1, 100), null);
  assert.equal(evenStack(Number("x"), 1, 5), null);
});

test("changing an earlier set does not bring back a weight that was failed", () => {
  const press = { finding: true, loadMode: "kg", repMin: 8, repMax: 10, increment: 7, weights: [25, 32, 39, 45, 52] } as SessionExercise;
  const sets = [{ weightKg: 39, reps: 8, rir: 4 }, { weightKg: 45, reps: 3, rir: 0 }, { weightKg: 45, reps: 8 }];
  assert.equal(settle(press, sets)[2].weightKg, 32);
  assert.equal(settle(press, [sets[0], sets[2]])[1].weightKg, 45);
  assert.deepEqual(settle({ ...press, finding: undefined }, sets), sets);
});

test("a workout can be put in another order, with its usual sets", () => {
  const lifts = [{ id: "a", sets: 2, planSets: 3 }, { id: "b", sets: 4 }, { id: "c", sets: 1 }] as Exercise[];
  const slots = planned([{ exerciseId: "a" }, { exerciseId: "b", sets: 2 }], lifts);
  assert.deepEqual(slots.map((slot) => slot.sets), [3, 2]);
  const raised = { sets: 4, planSets: 5, minSets: 2, raised: true } as Exercise;
  assert.equal(setsNow({ exerciseId: "a", sets: 3 }, raised), 2);
  assert.equal(setsNow({ exerciseId: "a", sets: 3 }, { ...raised, raised: false }), 3);
  const more = addSlot(slots, lifts[2]);
  assert.deepEqual(moveSlot(more, 2, -1).map((slot) => slot.exerciseId), ["a", "c", "b"]);
});

test("the time left counts the rest, the sets to come and the rests between them", () => {
  const exercise = { loadMode: "kg", restSec: 100, restMax: 180, tempo } as SessionExercise; // 5 seconds a rep
  const log = { warmups: [{ weightKg: 11, reps: 6 }], warmed: 0, sets: [{ reps: 10 }, { reps: 10 }], feedback: "" };
  assert.equal(liftSeconds(exercise, log, 0), 30 + 60 + 50 + 100 + 50);
  assert.equal(liftSeconds(exercise, { ...log, skipped: true }, 0), 50 + 100 + 50);
  const resting = { ...log, warmed: 1, sets: [{ reps: 10, rir: 2, at: "x" }, { reps: 10 }, { reps: 10 }] };
  assert.equal(liftSeconds(exercise, resting, 40), 40 + 50 + 100 + 50);
  assert.equal(liftSeconds(exercise, { ...log, warmed: 1, sets: [{ reps: 10, rir: 2, at: "x" }] }, 40), 0);
  assert.equal(liftSeconds({ ...exercise, tempo: undefined, loadMode: "seconds" }, { ...log, warmups: [], sets: [{ seconds: 45 }] }, -5), 45);
  assert.equal(aboutMinutes(245), "~4");
  assert.equal(aboutMinutes(10), "~1");
  assert.equal(aboutMinutes(0), "0");
});
