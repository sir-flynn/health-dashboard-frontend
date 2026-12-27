import { useState, type ChangeEvent } from "react";
import { api } from "../api";
import { patiently } from "../lib/patiently";
import { forSession, readExport } from "../lib/healthExport";
import type { HeartSession } from "../types";

/** Sleep and weight from just before the first workout count too. */
const WEEK = 7 * 24 * 3600;
/** The most runs the log keeps. */
const RUNS = 1000;

/** Catches up on past workouts from the file the Health app exports. */
export function HealthImport({ sessions, onDone }: { sessions: HeartSession[]; onDone: () => Promise<void> }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !sessions.length) return;
    setBusy(true);
    setError("");
    setStatus("Reading the file. Keep this page open.");
    try {
      const first = Math.min(...sessions.map((s) => Date.parse(s.date) / 1000));
      const data = await readExport(file, first - WEEK, (read) => setStatus(`Reading the file, ${read} MB so far. Keep this page open.`));
      let matched = 0;
      for (const [index, session] of sessions.entries()) {
        setStatus(`Matching workout ${index + 1} of ${sessions.length}.`);
        const body = forSession(data, session);
        if (body) matched += (await patiently(() => api.syncHeart(body))).matched;
      }
      const runs = data.runs.length ? (await patiently(() => api.saveRuns(data.runs.slice(-RUNS)))).saved : 0;
      const updated = [matched ? `${matched} of ${sessions.length} workouts updated.` : "", runs ? `${runs} runs added or updated.` : ""];
      setStatus(updated.filter(Boolean).join(" ") || "Nothing new. Everything it could use is already up to date.");
      await onDone();
    } catch (err) {
      setStatus("");
      setError(err instanceof Error ? err.message : "That file could not be read.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Catch up on past workouts</h2>
      <ol className="steps">
        <li>Open Health and tap your picture at the top right.</li>
        <li>Tap Export All Health Data. It can take a few minutes.</li>
        <li>Choose Save to Files, then come back here and pick that zip.</li>
      </ol>
      <p className="quiet">The file is read on your phone. Only the data around your gym sessions, and the date, distance and time of each run, is sent to your log.</p>
      <label className={busy ? "primary file is-busy" : "primary file"}>
        Choose the export
        <input type="file" accept=".zip,application/zip" disabled={busy || !sessions.length} onChange={(event) => void run(event)} />
      </label>
      <p role="status" className="suggestion">{status}</p>
      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
