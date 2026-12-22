import type { CSSProperties } from "react";
import { bowWave, spray } from "../lib/spray";

const HULL = "M0 -60C8 -50 17 -28 18 -4L17 42Q16 48 10 48H-10Q-16 48 -17 42L-18 -4C-17 -28 -8 -50 0 -60Z";
const DECK = "M0 -45C6 -36 11 -22 12 -4L11 41H-11L-12 -4C-11 -22 -6 -36 0 -45Z";
/** The cabin and two engines, which show up hottest. */
const HOT = "M-8 -9Q0 -15 8 -9L9 12H-9ZM-13 45H-4V60Q-8.5 65 -13 60ZM4 45H13V60Q8.5 65 4 60Z";
const SEATS = "M-8 20H8V26H-8ZM-8 31H8V36H-8Z";
/** Pixels the deck slides over the hull at full lean. */
const LEAN = 3.5;

/** A small fast boat seen from above. Its middle is always exactly on the line. */
export function Boat({
  x,
  y,
  turned,
  lean,
  force,
  sway,
  now,
}: {
  x: number;
  y: number;
  /** Degrees, with 90 pointing right. */
  turned: number;
  /** From -1, all the way to the left, to 1. */
  lean: number;
  /** How hard it throws water, from 0 to 1. */
  force: number;
  /** How much it rocks, from 0 under way to 1 at rest. */
  sway: number;
  now: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turned}) scale(0.74)`}>
      {force > 0 ? (
        <g opacity={force}>
          <path className="boat-bow-wave" d={bowWave(now, force)} />
          <path className="boat-spray" d={spray(now, force)} />
        </g>
      ) : null}
      <g className={sway > 0 ? "boat-rocking" : undefined} style={{ "--sway": sway } as CSSProperties}>
        <path className="boat-side" d={HULL} />
        <g transform={`translate(${lean * LEAN} 0)`}>
          <path className="boat-hull" d={HULL} />
          <path className="boat-deck" d={DECK} />
          <path className="boat-seats" d={SEATS} />
          <path className="boat-light" d={HOT} />
        </g>
      </g>
    </g>
  );
}
