import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError, api } from "../api";
import { HealthImport } from "../components/HealthImport";
import { Runs } from "../components/Runs";
import { ShortcutSteps } from "../components/ShortcutSteps";
import { formatDate } from "../lib/format";
import type { HeartSession, HeartStatus, HeartSummary } from "../types";

export function AppleHealth() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<HeartStatus | null>(null);
  const [error, setError] = useState("");
  const [imports, setImports] = useState(0);

  const load = useCallback(async () => {
    setError("");
    try {
      setStatus(await api.heartStatus());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setError(err instanceof Error ? err.message : "That did not load.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function finished() {
    setImports((count) => count + 1);
    await load();
  }

  return (
    <main className="shell">
      <header className="topbar">
        <button className="text" onClick={() => navigate("/")}>Close</button>
      </header>
      <h1>Apple Health</h1>
      <p className="suggestion">This is optional. The app plans your workouts the same way without it.</p>
      <p>With an iPhone and an Apple Watch, each workout can also show your heart rate, sleep, body weight and active energy. Start a workout on your watch when you start one here.</p>
      {error ? <p className="error">{error}</p> : null}
      {status ? (
        <>
          {status.sessions.length ? <Matched sessions={status.sessions} onOpen={(id) => navigate(`/history/${id}`)} /> : null}
          <Runs version={imports} />
          <ShortcutSteps syncKey={status.key} />
          {status.sessions.length ? <HealthImport sessions={status.sessions} onDone={finished} /> : null}
        </>
      ) : null}
    </main>
  );
}

function Matched({ sessions, onOpen }: { sessions: HeartSession[]; onOpen: (id: string) => void }) {
  return (
    <section>
      <h2>Matched so far</h2>
      <ul className="recent">
        {sessions.map((session) => (
          <li key={session.id}>
            <button onClick={() => onOpen(session.id)}>
              <span>{formatDate(session.date)}, {session.title}</span>
              <strong>{heartLine(session.heart)}</strong>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function heartLine(heart?: HeartSummary): string {
  if (!heart?.readings) return "Nothing matched yet";
  return heart.average ? `Average ${heart.average}, peak ${heart.peak} bpm` : `Peak ${heart.peak} bpm`;
}
