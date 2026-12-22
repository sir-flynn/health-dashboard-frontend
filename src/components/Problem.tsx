/** Shown in place of a page that has nothing to show yet. */
export function Problem({ error, loading, onRetry }: { error: string; loading: string; onRetry: () => Promise<void> }) {
  return (
    <main className="shell">
      <p className={error ? "error" : "suggestion"}>{error || loading}</p>
      {error ? <button className="primary" onClick={() => void onRetry()}>Try again</button> : null}
    </main>
  );
}
