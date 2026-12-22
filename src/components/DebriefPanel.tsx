import type { Debrief } from "../types";

/** Reacts to a finished workout: how it felt, what may explain that, and where it is heading. */
export function DebriefPanel({ debrief: { headline, text, explains, findings, progress, waiting } }: { debrief: Debrief }) {
  return (
    <section className="debrief findings" aria-live="polite">
      <h2>{headline}</h2>
      {text ? <p>{text}</p> : null}
      {findings.length ? (
        <>
          <h3>{explains ? "What may explain it" : "What was different"}</h3>
          <ul>
            {findings.map((finding) => (
              <li key={finding.text} className={finding.weight === "Minor" ? "is-minor" : undefined}>
                <small>{finding.weight}</small>
                <strong>{finding.text}</strong>
                <p>{finding.meaning}</p>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {progress.length ? (
        <>
          <h3>Where you are heading</h3>
          <ul>
            {progress.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      ) : null}
      {waiting ? <p className="quiet">Waiting for your watch. End the workout on it and this will update by itself.</p> : null}
    </section>
  );
}
