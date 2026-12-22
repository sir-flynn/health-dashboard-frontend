import { Stepper } from "./Stepper";

const MAX_SETS = 8;

export function SlotEditor({
  name,
  sets,
  first,
  last,
  onSets,
  onMove,
  onRemove,
}: {
  name: string;
  sets: number;
  first: boolean;
  last: boolean;
  onSets: (sets: number) => void;
  onMove: (by: 1 | -1) => void;
  onRemove: () => void;
}) {
  const limit = (value: number) => Math.min(MAX_SETS, Math.max(1, Math.round(value)));
  return (
    <li className="slot-edit">
      <strong>{name}</strong>
      <Stepper label="sets" value={sets} max={MAX_SETS} onStep={(direction) => limit(sets + direction)} onChange={(next) => onSets(limit(next))} />
      <div className="slot-moves">
        <button type="button" className="text" disabled={first} aria-label={`Move ${name} up`} onClick={() => onMove(-1)}>Up</button>
        <button type="button" className="text" disabled={last} aria-label={`Move ${name} down`} onClick={() => onMove(1)}>Down</button>
        <button type="button" className="text" aria-label={`Remove ${name}`} onClick={onRemove}>Remove</button>
      </div>
    </li>
  );
}
