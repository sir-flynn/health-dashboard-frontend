import { canVibrate, type Signals } from "../lib/signals";

export function SignalToggles({ signals, onChange }: { signals: Signals; onChange: (patch: Partial<Signals>) => void }) {
  return (
    <>
      <div className="swap" role="group" aria-label="Picture">
        <button type="button" aria-pressed={signals.boat} className={signals.boat ? "is-on" : ""} onClick={() => onChange({ boat: true })}>
          Boat
        </button>
        <button type="button" aria-pressed={!signals.boat} className={signals.boat ? "" : "is-on"} onClick={() => onChange({ boat: false })}>
          Plain line
        </button>
      </div>
      <div className="swap" role="group" aria-label="Signals">
        <button type="button" aria-pressed={signals.light} className={signals.light ? "is-on" : ""} onClick={() => onChange({ light: !signals.light })}>
          Light
        </button>
        <button type="button" aria-pressed={signals.sound} className={signals.sound ? "is-on" : ""} onClick={() => onChange({ sound: !signals.sound })}>
          Sound
        </button>
        {canVibrate ? (
          <button type="button" aria-pressed={signals.vibrate} className={signals.vibrate ? "is-on" : ""} onClick={() => onChange({ vibrate: !signals.vibrate })}>
            Vibrate
          </button>
        ) : null}
      </div>
    </>
  );
}
