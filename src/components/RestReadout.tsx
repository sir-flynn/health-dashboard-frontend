import { clock, restLeft, type Rest } from "../lib/rest";
import { aboutMinutes } from "../lib/timeLeft";
import { usePeek } from "../lib/usePeek";
import { Readout } from "./Readout";

const HINT = "Shows the time left on this lift";

/** The rest in large figures. Once it has run over, it counts up. A tap shows how long the whole lift still takes. */
export function RestReadout({ rest, now, note, timeLeft }: { rest: Rest; now: number; note?: string; timeLeft: (resting: number) => number }) {
  const [peeking, peek] = usePeek(now);
  const left = restLeft(rest, now);
  if (peeking) return <Readout value={aboutMinutes(timeLeft(left))} word="min left" detail="on this lift" hint={HINT} onTap={peek} />;
  if (left <= 0) return <Readout value={clock(-left)} word="Over" detail="Rest done" hint={HINT} onTap={peek} />;
  return <Readout value={clock(Math.ceil(left))} word="Rest" detail={note ?? `of ${clock(rest.seconds)}`} hint={HINT} onTap={peek} />;
}
