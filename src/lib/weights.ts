import type { Unit } from "../types";

/** The usual plate sizes, heaviest first. */
export const PLATES: Record<Unit, number[]> = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };
/** The size that gyms have few of. */
const SCARCE: Record<Unit, number> = { kg: 25, lb: 35 };
const GRAIN = 0.25;
const CLOSE = 0.05;

/** The next loadable weight: a pin on the stack, or one increment without a stack. */
export function stepWeight(value: number, direction: 1 | -1, increment: number, weights?: number[]): number {
  if (!weights?.length) return Math.max(0, round2(value + direction * increment));
  const next =
    direction === 1
      ? weights.find((pin) => pin > value + CLOSE)
      : [...weights].reverse().find((pin) => pin < value - CLOSE);
  return next ?? value;
}

/** The heaviest weight that can be loaded and is no heavier. Below the lightest pin, it is that pin. */
export function snapDown(value: number, increment: number, weights?: number[]): number {
  if (weights?.length) return weights.filter((pin) => pin <= value + CLOSE).pop() ?? weights[0];
  return increment > 0 ? round2(Math.floor(value / increment + 0.001) * increment) : value;
}

const MOST_PINS = 60;

/** The weights typed for a stack, or null when they are not at least two, going up. */
export function readStack(text: string): number[] | null {
  const pins = text.split(/[\s,;]+/).filter(Boolean).map(Number);
  const rising = pins.every((pin, index) => pin > (pins[index - 1] ?? 0));
  return rising && pins.length >= 2 && pins.length <= MOST_PINS ? pins : null;
}

/** A stack that goes up evenly. */
export function evenStack(first: number, gap: number, last: number): number[] | null {
  if (!(first > 0 && gap > 0 && last > first) || (last - first) / gap > MOST_PINS - 1) return null;
  return Array.from({ length: Math.floor((last - first) / gap + 0.001) + 1 }, (_, index) => round2(first + index * gap));
}

/** The fewest plates for one side, heaviest first. The scarce one is only used when it saves a plate, so 30 kg is 20 + 10, not 25 + 5. */
function platesFor(perSide: number, sizes: number[], scarce: number): number[] | null {
  const all = fewest(perSide, sizes);
  const without = fewest(perSide, sizes.filter((size) => size !== scarce));
  return all && without && without.length <= all.length ? without : all;
}

/** Works up in steps of a quarter, which every plate is a multiple of. */
function fewest(perSide: number, sizes: number[]): number[] | null {
  const goal = Math.round(perSide / GRAIN);
  if (Math.abs(goal * GRAIN - perSide) > 0.01) return null;
  const best: (number[] | null)[] = [[]];
  for (let at = 1; at <= goal; at++) {
    best[at] = null;
    for (const size of sizes) {
      const rest = best[at - Math.round(size / GRAIN)];
      if (rest && rest.length + 1 < (best[at]?.length ?? Infinity)) best[at] = [size, ...rest];
    }
  }
  return best[goal]?.slice().sort((a, b) => b - a) ?? null;
}

export function platesLabel(perSide: number, { plates: have, unit = "kg" }: { plates?: number[]; unit?: Unit } = {}): string {
  if (perSide <= 0) return "No plates";
  const plates = platesFor(perSide, have?.length ? have : PLATES[unit], SCARCE[unit]);
  if (!plates) return "Those plates do not add up to this weight";
  const sizes = [...new Set(plates)];
  return `${sizes.map((size) => `${plates.filter((plate) => plate === size).length} × ${size} ${unit}`).join(" + ")} each side`;
}

export function totalLabel(perSide: number, { barKg: bar = 0, unit = "kg" }: { barKg?: number; unit?: Unit } = {}): string {
  const plates = round2(perSide * 2);
  return bar ? `${round2(plates + bar)} ${unit} in total with the ${bar} ${unit} bar` : `${plates} ${unit} of plates in total`;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
