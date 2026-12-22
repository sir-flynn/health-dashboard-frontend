import { scatter } from "./wake.ts";

const DROPS = 7;
/** How many times a second each drop is thrown again. */
const RATE = 2.6;

/** Water thrown off both sides of the bow, in the boat's own units with the bow at the top. It only ever goes back and out, so the dots ahead stay clear. */
export function spray(now: number, force: number): string {
  let path = "";
  for (let drop = 0; drop < DROPS; drop++) {
    for (const side of [-1, 1]) {
      const turn = now * RATE + drop / DROPS + (side > 0 ? 0.07 : 0);
      const flown = turn - Math.floor(turn);
      const reach = 0.6 + 0.4 * scatter(Math.floor(turn) * DROPS + drop);
      const x = 9 + flown * 34 * force * reach;
      const y = -40 + flown * 62;
      const length = (1 - flown) * 12 * force;
      path += `M${(side * x).toFixed(1)} ${y.toFixed(1)}l${(side * length * 0.45).toFixed(1)} ${length.toFixed(1)}`;
    }
  }
  return path;
}

/** The sheet of water the bow pushes up on each side. Its outer edge shakes a little. */
export function bowWave(now: number, force: number): string {
  return [-1, 1]
    .map((side) => {
      const shake = Math.sin(now * 31 + side) + Math.sin(now * 19 - side);
      const out = 22 + (13 + shake * 1.5) * force;
      const back = 8 + 14 * force;
      return `M${side * 5} -50Q${(side * out * 0.8).toFixed(1)} -34 ${(side * out).toFixed(1)} ${back.toFixed(1)}Q${side * 18} -8 ${side * 14} -26Z`;
    })
    .join("");
}
