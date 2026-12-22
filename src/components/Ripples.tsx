/** Rings in the water around a waiting boat. They stay behind and fade as it sets off. */
export function Ripples({ x, y, strength }: { x: number; y: number; strength: number }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={strength}>
      <path className="ripple" d={HULL_RING} />
      <path className="ripple is-late" d={HULL_RING} />
    </g>
  );
}

const HULL_RING = "M-46 0C-46 -17 -20 -18 2 -17C24 -16 40 -8 50 0C40 8 24 16 2 17C-20 18 -46 17 -46 0Z";
