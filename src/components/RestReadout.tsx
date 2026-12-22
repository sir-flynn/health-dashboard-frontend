import { clock, restLeft, type Rest } from "../lib/rest";
import { Readout } from "./Readout";

/** The rest in large figures. Once it has run over, it counts up. */
export function RestReadout({ rest, now, note }: { rest: Rest; now: number; note?: string }) {
  const left = restLeft(rest, now);
  if (left <= 0) return <Readout value={clock(-left)} word="Over" detail="Rest done" />;
  return <Readout value={clock(Math.ceil(left))} word="Rest" detail={note ?? `of ${clock(rest.seconds)}`} />;
}
