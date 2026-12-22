import { useSize } from "../lib/useSize";
import type { HeartDetail } from "../types";

const TOP = 14;
const BOTTOM = 26;
const LEFT = 36;
/** A longer gap than this means the watch was not reading, so the line breaks. */
const GAP = 90;
const STEP = 20;

/** Heart rate through the workout. The faint uprights are where each exercise was saved. */
export function HeartChart({ detail }: { detail: HeartDetail }) {
  const { ref, size } = useSize<HTMLDivElement>();
  const { beats, exercises, start } = detail;
  const end = beats[beats.length - 1][0];
  const rates = beats.map(([, bpm]) => bpm);
  const low = Math.floor(Math.min(...rates) / STEP) * STEP;
  const high = Math.max(low + STEP, Math.ceil(Math.max(...rates) / STEP) * STEP);
  const x = (at: number) => LEFT + ((at - start) / Math.max(1, end - start)) * (size.width - LEFT);
  const y = (bpm: number) => TOP + ((high - bpm) / (high - low)) * (size.height - TOP - BOTTOM);
  const path = beats
    .map(([at, bpm], i) => `${i && at - beats[i - 1][0] <= GAP ? "L" : "M"}${x(at).toFixed(1)} ${y(bpm).toFixed(1)}`)
    .join("");
  const guides = Array.from({ length: (high - low) / STEP + 1 }, (_, i) => low + i * STEP);
  return (
    <div
      ref={ref}
      className="heart-chart"
      role="img"
      aria-label={`Heart rate over ${Math.round((end - start) / 60)} minutes, from ${Math.min(...rates)} to ${Math.max(...rates)} beats a minute`}
    >
      {size.width ? (
        <svg width={size.width} height={size.height} aria-hidden="true">
          {guides.map((bpm) => (
            <g key={bpm}>
              <line className="heart-guide" x1={LEFT} x2={size.width} y1={y(bpm)} y2={y(bpm)} />
              <text x={LEFT - 8} y={y(bpm) + 5} textAnchor="end">{bpm}</text>
            </g>
          ))}
          {exercises.filter((item) => item.to < end).map((item) => (
            <line key={item.exerciseId} className="heart-mark" x1={x(item.to)} x2={x(item.to)} y1={TOP} y2={size.height - BOTTOM} />
          ))}
          <path d={path} />
          <text x={LEFT} y={size.height - 4}>Start</text>
          <text x={size.width} y={size.height - 4} textAnchor="end">{Math.round((end - start) / 60)} min</text>
        </svg>
      ) : null}
    </div>
  );
}
