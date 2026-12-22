import type { Session } from "../types";
import { NoteField } from "./NoteField";

export function Summary({
  session,
  notes,
  busy,
  error,
  onNotes,
  onReturn,
  onFinish,
}: {
  session: Session;
  notes: string;
  busy: boolean;
  error: string;
  onNotes: (notes: string) => void;
  onReturn: () => void;
  onFinish: () => void;
}) {
  const logged = session.queue.filter((exercise) => exercise.status === "done").length;
  return (
    <>
      <h1>{session.title}</h1>
      <p className="suggestion">
        {logged} of {session.queue.length} logged. This is what changes next time.
      </p>
      <ul className="board">
        {session.queue.map((exercise) => (
          <li key={exercise.exerciseId} className="board-row">
            <div>
              <strong>{exercise.name}</strong>
              <small>{exercise.status === "done" ? exercise.adjustment || "Logged" : "Not logged"}</small>
            </div>
          </li>
        ))}
      </ul>
      <NoteField label="Notes on this workout" hint="How you felt, and anything to change" value={notes} onChange={onNotes} />
      {error ? <p className="error">{error}</p> : null}
      {logged < session.queue.length ? (
        <button type="button" className="ghost" onClick={onReturn}>
          Go back to the ones not logged
        </button>
      ) : null}
      <button type="button" className="primary" disabled={busy} onClick={onFinish}>
        Finish workout
      </button>
    </>
  );
}
