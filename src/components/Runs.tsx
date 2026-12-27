import { useEffect, useState } from "react";
import { ApiError, api } from "../api";
import { formatDate } from "../lib/format";
import type { RunLine } from "../types";

/** Every run found so far. One that was not really a run can be taken out. */
export function Runs({ version }: { version: number }) {
  const [runs, setRuns] = useState<RunLine[]>([]);
  const [asking, setAsking] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const show = (loaded: RunLine[]) => {
      setRuns(loaded);
      setError("");
    };
    api.runs().then(show).catch((err: unknown) => {
      if (err instanceof ApiError && err.status === 401) return;
      setError(err instanceof Error ? err.message : "Your runs did not load.");
    });
  }, [version]);

  async function remove(start: number) {
    setError("");
    setBusy(true);
    try {
      await api.removeRun(start);
      setRuns((all) => all.filter((run) => run.start !== start));
    } catch (err) {
      setError(err instanceof Error ? err.message : "That run was not removed.");
    } finally {
      setBusy(false);
    }
  }

  if (!runs.length) return error ? <p className="error">{error}</p> : null;
  return (
    <details>
      <summary>Runs found: {runs.length}</summary>
      {error ? <p className="error">{error}</p> : null}
      <ul className="board">
        {runs.map((run) => (
          <li key={run.start} className="board-row">
            <div>
              <strong>{run.text}</strong>
              <small>{formatDate(run.date)}</small>
            </div>
            {asking === run.start ? (
              <button className="danger" disabled={busy} onClick={() => void remove(run.start)}>Remove for good</button>
            ) : (
              <button className="text" aria-label={`Remove the run on ${formatDate(run.date)}`} onClick={() => setAsking(run.start)}>Remove</button>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
