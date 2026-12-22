import { useState } from "react";
import { api, setPin } from "../api";

export function Unlock({ onUnlock }: { onUnlock: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.checkPin(code.trim());
      setPin(code.trim());
      onUnlock();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That code is not right.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <h1>Training</h1>
      <p className="suggestion">Enter the site code once. This phone will remember it.</p>
      <form onSubmit={submit}>
        <input
          className="pin-input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value)}
          aria-label="Site code"
        />
        {error ? <p className="error">{error}</p> : null}
        <button className="primary" type="submit" disabled={busy || code.trim().length < 8}>
          Unlock
        </button>
      </form>
    </main>
  );
}
