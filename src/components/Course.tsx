import { useMemo } from "react";
import { dots, dotTimes, heading, IN_VIEW, lean, lineY, SPEED, trace, type Height } from "../lib/course";
import { useSize } from "../lib/useSize";
import { power, WAKE_FROM, wakePoints } from "../lib/wake";
import { Boat } from "./Boat";
import { Ripples } from "./Ripples";
import { Sea } from "./Sea";
import { Wake } from "./Wake";

/** How far a picture with no end needs its line worked out, in seconds. */
const STILL_PICTURE = 20;
/** How long the rocking and the ripples take to settle once the boat sets off, in seconds. */
const SETTLE = 1;

/** The night feed. The dotted line is the movement still to come, and the boat is where the weight should be now. */
export function Course({
  course,
  now,
  end = Infinity,
  boat = true,
  glow,
  across = 0.33,
}: {
  course: Height;
  now: number;
  end?: number;
  boat?: boolean;
  /** Lights up the whole feed, so a phase can be seen without looking straight at it. */
  glow?: "red" | "pale";
  /** Where the boat sits, from 0 at the left to 1 at the right. */
  across?: number;
}) {
  const { ref, size } = useSize<HTMLDivElement>();
  const x = size.width * across;
  const box = { ...size, boatX: x };
  const y = lineY(course(now), box);
  // One extra second on each side keeps the ends of the line out of sight.
  const from = now - x / SPEED - 1;
  const to = now + (size.width - x) / SPEED + 1;
  const times = useMemo(
    () => dotTimes(course, Number.isFinite(end) ? end : STILL_PICTURE, { width: 0, height: size.height, boatX: 0 }),
    [course, end, size.height],
  );
  const turned = heading(course, now, box);
  const waiting = Math.max(0, 1 - (now - IN_VIEW) / SETTLE);
  return (
    <div ref={ref} className={glow ? `course is-${glow}` : "course"} aria-hidden="true">
      {boat ? <Sea travelled={now * SPEED} /> : null}
      {size.width ? (
        <svg width={size.width} height={size.height}>
          <path className="course-rail" d={`M0 ${lineY(1, box)}H${size.width}M0 ${lineY(0, box)}H${size.width}`} />
          {boat ? (
            <>
              {waiting > 0 ? <Ripples x={x - (now - IN_VIEW) * SPEED} y={y} strength={waiting} /> : null}
              <Wake
                points={wakePoints(course, now, turned, box)}
                line={trace(course, Math.max(from, WAKE_FROM), now, now, box)}
                boatX={x}
              />
            </>
          ) : (
            <path className="course-wake" d={trace(course, from, now, now, box)} />
          )}
          <path className="course-ahead" d={dots(times, course, now + (boat ? 1 : 0.4), to, now, box)} />
          {boat ? (
            <Boat x={x} y={y} turned={turned} lean={lean(course, now, box)} force={Math.max(0, power(course, now) - 0.3) / 0.7} sway={waiting} now={now} />
          ) : (
            <circle className="course-dot" cx={x} cy={y} r="14" />
          )}
        </svg>
      ) : null}
    </div>
  );
}
