import type { Tempo } from "../types";
import { beatAt, repSeconds } from "./pacer.ts";

/** How high the weight is at a moment in the set, from 0 to 1. The set starts at 0 seconds. */
export type Height = (seconds: number) => number;

/** The picture in pixels, and how far across it the boat sits. */
export interface Box {
  width: number;
  height: number;
  boatX: number;
}

/** How far the water moves in a second, in pixels. */
export const SPEED = 44;

/** The start of the line waits this far ahead until the count reaches it. */
export const IN_VIEW = -3;

const SAMPLES = 12;
const DOT_GAP = 14;
const DOT_STEP = 1 / 60;
/** Where the dots begin, in seconds. It is before any count-in comes into view. */
const DOTS_FROM = -20;
const EDGE = 0.18;

export function repCourse(tempo: Tempo, reps: number): Height {
  const start = beatAt(tempo, 0).height;
  const end = repSeconds(tempo) * reps;
  return (seconds) => (seconds <= 0 || seconds >= end ? start : beatAt(tempo, seconds).height);
}

/** A hold has nothing to raise or lower, so the line stays level. */
export const holdCourse: Height = () => 0.5;

export function lineY(level: number, box: Box): number {
  return box.height * (1 - EDGE - level * (1 - 2 * EDGE));
}

/** The line between two moments, drawn so that now sits under the boat. */
export function trace(course: Height, from: number, to: number, now: number, box: Box): string {
  const points: string[] = [];
  for (let step = Math.ceil(from * SAMPLES); step / SAMPLES < to; step++) {
    const seconds = step / SAMPLES;
    points.push(`${(box.boatX + (seconds - now) * SPEED).toFixed(1)} ${lineY(course(seconds), box).toFixed(1)}`);
  }
  return points.length > 1 ? `M${points.join("L")}` : "";
}

/** The moments that get a dot, evenly spaced along the line. They are fixed to the set, so the dots travel with the water. */
export function dotTimes(course: Height, to: number, box: Box): number[] {
  const times: number[] = [];
  let walked = 0;
  let last = lineY(course(DOTS_FROM), box);
  for (let seconds = DOTS_FROM; seconds < to; seconds += DOT_STEP) {
    const y = lineY(course(seconds), box);
    walked += Math.hypot(DOT_STEP * SPEED, y - last);
    last = y;
    if (walked < DOT_GAP) continue;
    walked -= DOT_GAP;
    times.push(seconds);
  }
  return times;
}

/** Draws the dots between two moments. Each one is a line with no length and round ends. */
export function dots(times: number[], course: Height, from: number, to: number, now: number, box: Box): string {
  return times
    .filter((seconds) => seconds > from && seconds < to)
    .map((seconds) => `M${(box.boatX + (seconds - now) * SPEED).toFixed(1)} ${lineY(course(seconds), box).toFixed(1)}h0`)
    .join("");
}

/** Moments around now that share in the heading. They are even on both sides, so the boat turns smoothly without lagging. */
const LOOKS = [-0.2, -0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15, 0.2];

/** Degrees the boat is turned, with 90 pointing right. It turns a little less than the line, which looks calmer. */
export function heading(course: Height, now: number, box: Box): number {
  const reach = 0.04;
  const slope = (at: number) => (lineY(course(at + reach), box) - lineY(course(at - reach), box)) / (2 * reach * SPEED);
  const total = LOOKS.reduce((sum, look) => sum + Math.atan(slope(now + look)), 0);
  return 90 + (total / LOOKS.length) * (180 / Math.PI) * 0.9;
}

/** How far the boat leans, from -1 to 1. It leans into the turn, and more in a quick one. */
export function lean(course: Height, now: number, box: Box): number {
  const turn = heading(course, now + 0.05, box) - heading(course, now - 0.05, box);
  return Math.max(-1, Math.min(1, turn / 25));
}
