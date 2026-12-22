import { IN_VIEW, lineY, SPEED, type Box, type Height } from "./course.ts";

/** A place the stern has passed. It stays put in the water while the foam spreads out from it. */
export interface WakePoint {
  x: number;
  y: number;
  /** The direction straight out to the side, one pixel long. */
  sideX: number;
  sideY: number;
  /** Seconds since the stern was here. */
  age: number;
  /** Seconds between the start of the wake and here. */
  begun: number;
  /** How hard the boat was working here, from 0 to 1. */
  power: number;
  /** A fixed number for this place, so its foam keeps its shape from frame to frame. */
  seed: number;
}

/** From the middle of the boat to its propellers, in pixels. */
export const STERN = 38;

/** The boat waits before it sets off, so there is no wake from before then. */
export const WAKE_FROM = IN_VIEW - STERN / SPEED;

const SAMPLES = 16;
/** The foam leaves the propellers, then joins the line over this many pixels. */
const JOIN = 26;
const FLECKS = 3;
/** Seconds of wake kept past the left edge, so its end stays out of sight. */
const OFF_SCREEN = 0.5;
/** The longest that churned water lasts, in seconds. */
export const CHURN_LIFE = 1.1;

/** How hard the boat works to climb or drop, from 0 on the level to 1 on a fast drive. */
export function power(course: Height, now: number): number {
  const reach = 0.05;
  return Math.min(1, Math.abs(course(now + reach) - course(now - reach)) / (2 * reach));
}

/** A number from 0 to 1 that looks random but is always the same for the same seed. */
export function scatter(seed: number): number {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
}

/** The path behind the boat, newest first. */
export function wakePoints(course: Height, now: number, turned: number, box: Box): WakePoint[] {
  if (now <= IN_VIEW) return [];
  const start = Math.max(WAKE_FROM, now - box.boatX / SPEED - OFF_SCREEN);
  const angle = (turned * Math.PI) / 180;
  const stern = { x: box.boatX - Math.sin(angle) * STERN, y: lineY(course(now), box) + Math.cos(angle) * STERN };
  const points: WakePoint[] = [];
  let before = { seconds: now, height: course(now), x: box.boatX, y: lineY(course(now), box), walked: 0 };
  let left = { seconds: now, x: 0, y: 0 };

  for (let step = Math.ceil(now * SAMPLES) - 1; before.seconds > start; step--) {
    const seconds = Math.max(start, step / SAMPLES);
    const height = course(seconds);
    const x = box.boatX + (seconds - now) * SPEED;
    const y = lineY(height, box);
    const length = Math.hypot(before.x - x, before.y - y);
    const walked = before.walked + length;
    const side = { sideX: (y - before.y) / length, sideY: (before.x - x) / length };
    const work = Math.min(1, Math.abs(before.height - height) / (before.seconds - seconds));

    if (walked >= STERN) {
      if (!points.length) {
        const part = (STERN - before.walked) / length;
        const onLine = { x: before.x + (x - before.x) * part, y: before.y + (y - before.y) * part };
        left = { seconds: before.seconds + (seconds - before.seconds) * part, x: stern.x - onLine.x, y: stern.y - onLine.y };
        points.push({ ...stern, ...side, age: 0, begun: left.seconds - start, power: work, seed: step + 1 });
      }
      const joined = Math.min(1, (walked - STERN) / JOIN);
      const pull = (1 - joined) ** 2 * (1 + 2 * joined);
      points.push({ x: x + left.x * pull, y: y + left.y * pull, ...side, age: left.seconds - seconds, begun: seconds - start, power: work, seed: step });
    }
    before = { seconds, height, x, y, walked };
  }
  return points;
}

/** How far foam has spread to each side, in pixels. Hard work throws it wider, and its edge is uneven. The far end is rounded off. */
export function spread({ age, begun, power, seed }: WakePoint): number {
  const opened = 1 - Math.exp(-age / 0.8);
  const end = Math.sqrt(Math.min(1, begun * 3));
  return end * (6 + opened * (8 + 11 * power) * (0.85 + 0.3 * scatter(seed)));
}

/** The churned water straight behind the propellers. It narrows to nothing as it settles. */
export function churn({ age, power, seed }: WakePoint): number {
  const life = 0.35 + (CHURN_LIFE - 0.35) * power;
  return Math.max(0, 1 - age / life) * (5 + 6 * scatter(seed + 0.5));
}

/** A closed shape as wide as asked at each point. */
export function ribbon(points: WakePoint[], width: (point: WakePoint) => number): string {
  if (points.length < 2) return "";
  const edge = (side: number) =>
    points.map((point) => {
      const out = width(point) * side;
      return { x: point.x + point.sideX * out, y: point.y + point.sideY * out };
    });
  return `M${curve(edge(1))}L${curve(edge(-1).reverse())}Z`;
}

/** Rounds the corners by bending through the middle of each step. */
function curve(places: Array<{ x: number; y: number }>): string {
  const end = places.length - 1;
  let path = pair(places[0].x, places[0].y);
  for (let index = 1; index < end; index++) {
    const { x, y } = places[index];
    const next = places[index + 1];
    path += `Q${pair(x, y)} ${pair((x + next.x) / 2, (y + next.y) / 2)}`;
  }
  return `${path}L${pair(places[end].x, places[end].y)}`;
}

/** Bits of foam that drift out from the propellers and go. Hard work leaves more of them, and they last longer. */
export function flecks(points: WakePoint[]): string {
  let path = "";
  for (let index = 1; index < points.length; index++) {
    const point = points[index];
    const next = points[index - 1];
    for (let fleck = 0; fleck < FLECKS; fleck++) {
      const seed = point.seed * FLECKS + fleck;
      if (point.age > (0.4 + 2.4 * point.power) * scatter(seed + 0.3)) continue;
      const out = (scatter(seed) * 2 - 1) * (spread(point) + 2);
      const along = scatter(seed + 0.7);
      const x = point.x + (next.x - point.x) * along + point.sideX * out;
      const y = point.y + (next.y - point.y) * along + point.sideY * out;
      const streak = 4 * scatter(seed + 0.9);
      path += `M${pair(x, y)}l${pair(point.sideY * streak, -point.sideX * streak)}`;
    }
  }
  return path;
}

function pair(x: number, y: number): string {
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}
