import { useState } from "react";
import { trimNum, unitOf } from "../lib/format";
import { evenStack, readStack } from "../lib/weights";
import type { SessionExercise } from "../types";

/** Machines differ, so the weights on this one can be typed in. */
export function StackWeights({ exercise, busy, onSave }: { exercise: SessionExercise; busy: boolean; onSave: (weights: number[]) => void }) {
  const [text, setText] = useState(() => (exercise.weights ?? []).map(trimNum).join(", "));
  const [even, setEven] = useState({ first: "", gap: "", last: "" });
  const weights = readStack(text);
  const filled = evenStack(Number(even.first), Number(even.gap), Number(even.last));
  const unit = unitOf(exercise);
  const fields = [
    ["first", "Lightest"],
    ["gap", "Goes up by"],
    ["last", "Heaviest"],
  ] as const;
  return (
    <details>
      <summary>Different weights on your machine?</summary>
      <p>Type the numbers on the stack in {unit}, lightest first. The app will only suggest those.</p>
      <div className="stack-even">
        {fields.map(([name, label]) => (
          <label key={name}>
            {label}
            <input inputMode="decimal" value={even[name]} onChange={(event) => setEven({ ...even, [name]: event.target.value.replace(",", ".") })} />
          </label>
        ))}
      </div>
      <button type="button" className="ghost" disabled={!filled} onClick={() => filled && setText(filled.map(trimNum).join(", "))}>
        Fill in the list
      </button>
      <div className="note">
        <label htmlFor="stack-list">Every weight</label>
        <textarea id="stack-list" rows={3} value={text} onChange={(event) => setText(event.target.value)} />
      </div>
      <button type="button" className="ghost" disabled={busy || !weights} onClick={() => weights && onSave(weights)}>
        Save these weights
      </button>
    </details>
  );
}
