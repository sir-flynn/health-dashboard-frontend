import { useState } from "react";
import { bodyLabel, durationLabel } from "../lib/format";
import type { HeartDetail, HeartSummary, Unit } from "../types";
import { HeartChart } from "./HeartChart";

/** What the watch recorded for one workout. */
export function HeartPanel({
  summary,
  unit,
  detail,
  onForget,
}: {
  summary: HeartSummary;
  unit: Unit;
  detail: HeartDetail | null;
  onForget: () => Promise<void>;
}) {
  const [asking, setAsking] = useState(false);
  const facts = [
    ["Average", summary.average, `${summary.average} bpm`],
    ["Peak", summary.peak, `${summary.peak} bpm`],
    ["Drop between sets", summary.recovery, `${summary.recovery} bpm`],
    ["Length", summary.minutes, durationLabel(summary.minutes ?? 0)],
    ["Active energy", summary.kcal, `${summary.kcal} kcal`],
    ["Resting that day", summary.restingBpm, `${summary.restingBpm} bpm`],
    ["Sleep before", summary.sleepMin, durationLabel(summary.sleepMin ?? 0)],
    ["Body weight", summary.bodyKg, bodyLabel(summary.bodyKg ?? 0, unit)],
  ].filter(([, value]) => value);
  return (
    <section>
      <h2>Apple Health</h2>
      {detail && detail.beats.length > 1 ? <HeartChart detail={detail} /> : null}
      <dl className="heart-facts">
        {facts.map(([name, , text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      {asking ? (
        <div className="row-actions">
          <button type="button" className="ghost" onClick={() => setAsking(false)}>
            Keep it
          </button>
          <button type="button" className="danger" onClick={() => void onForget()}>
            Delete
          </button>
        </div>
      ) : (
        <button type="button" className="text" onClick={() => setAsking(true)}>
          Delete this health data
        </button>
      )}
    </section>
  );
}
