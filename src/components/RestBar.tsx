import { useEffect, useState } from "react";
import { clock, restLeft, type Rest } from "../lib/rest";
import { alarm, readSignals } from "../lib/signals";
import { useClock } from "../lib/useClock";

/** The rest at the top of the page. It also sounds the alarm for the set screen, which opens over it. */
export function RestBar({ rest, onAdjust, onRung, onStop }: { rest: Rest; onAdjust: (delta: number) => void; onRung: () => void; onStop: () => void }) {
  const [now, setNow] = useState(Date.now);
  useClock(false, setNow);
  const left = restLeft(rest, now);
  const over = left <= 0;

  useEffect(() => {
    if (!over || rest.rung) return;
    alarm(readSignals());
    onRung();
  }, [over, rest.rung, onRung]);

  return (
    <aside className={over ? "rest is-over" : "rest"} aria-label="Rest timer">
      <p>
        <strong>{over ? `+${clock(-left)}` : clock(Math.ceil(left))}</strong>
        <span>{over ? "Rest done" : `of ${clock(rest.seconds)}`}</span>
      </p>
      {over ? null : (
        <>
          <button type="button" aria-label="15 seconds less" onClick={() => onAdjust(-15)}>
            −15
          </button>
          <button type="button" aria-label="15 seconds more" onClick={() => onAdjust(15)}>
            +15
          </button>
        </>
      )}
      <button type="button" onClick={onStop}>
        {over ? "Close" : "End"}
      </button>
      <progress value={Math.max(0, Math.min(rest.seconds, rest.seconds - left))} max={rest.seconds || 1} />
    </aside>
  );
}
