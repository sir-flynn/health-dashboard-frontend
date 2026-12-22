import { useId } from "react";
import { SPEED } from "../lib/course";
import { churn, CHURN_LIFE, flecks, ribbon, spread, type WakePoint } from "../lib/wake";

/** Seconds until the foam is gone. */
const LIFE = 3.6;

/** Foam behind the boat, over the line it has followed. The water moves at a steady speed, so a fade from right to left is a fade with age. */
export function Wake({ points, line, boatX }: { points: WakePoint[]; line: string; boatX: number }) {
  const id = useId().replace(/\W/g, ""); // Safari may not find an id with other characters in it.
  const fade = { gradientUnits: "userSpaceOnUse", x1: boatX, x2: boatX - LIFE * SPEED, y1: 0, y2: 0 } as const;
  const lineFade = `${id}line`;
  const foamFade = `${id}foam`;
  return (
    <>
      <defs>
        <linearGradient id={foamFade} {...fade}>
          <stop className="wake-foam-new" offset="0.15" />
          <stop className="wake-foam-old" offset="1" />
        </linearGradient>
        <linearGradient id={lineFade} {...fade}>
          <stop className="wake-line-new" offset="0.3" />
          <stop className="wake-line-old" offset="1" />
        </linearGradient>
      </defs>
      <path style={{ fill: `url(#${foamFade})`, stroke: `url(#${foamFade})` }} d={ribbon(points, spread)} />
      <path className="wake-churn" d={ribbon(points.filter(({ age }) => age < CHURN_LIFE), churn)} />
      <path className="wake-flecks" d={flecks(points)} />
      <path className="wake-line" style={{ stroke: `url(#${lineFade})` }} d={line} />
    </>
  );
}
