import { reserveLabel, setLabel } from "../lib/format";
import type { SessionExercise, SetResult } from "../types";
import { ReservePicker } from "./ReservePicker";
import { SetControls } from "./SetControls";

export function SetRow({
  exercise,
  set,
  index,
  open,
  onOpen,
  onChange,
  onRate,
  onRemove,
}: {
  exercise: SessionExercise;
  set: SetResult;
  index: number;
  open: boolean;
  onOpen: () => void;
  onChange: (patch: SetResult) => void;
  onRate: (rir: number) => void;
  onRemove?: () => void;
}) {
  const timed = exercise.loadMode === "seconds";
  const rated = set.rir !== undefined;

  if (!open) {
    return (
      <li className={rated ? "set is-rated" : "set"}>
        <button type="button" className="set-line" onClick={onOpen}>
          <span className="set-number">{index + 1}</span>
          <strong>{setLabel(exercise, set)}</strong>
          <small>{rated ? reserveLabel(set.rir!, timed) : "To do"}</small>
        </button>
      </li>
    );
  }

  return (
    <li className="set is-open">
      <div className="set-head">
        <span className="set-number">{index + 1}</span>
        <strong>Set {index + 1}</strong>
        {onRemove ? (
          <button type="button" className="text" onClick={onRemove}>
            Remove
          </button>
        ) : null}
      </div>
      <SetControls exercise={exercise} value={set} onChange={onChange} />
      <ReservePicker value={set.rir} timed={timed} onPick={onRate} />
    </li>
  );
}
