const REPS = ["0", "1", "2", "3", "4+"];
const SECONDS = ["0", "5", "10", "15", "20+"];

/** Picking a number logs the set, so it is one tap to finish and start the rest. */
export function ReservePicker({ value, timed, onPick }: { value?: number; timed: boolean; onPick: (value: number) => void }) {
  return (
    <div className="reserve" role="group" aria-label={timed ? "Seconds left in you" : "Reps left in you"}>
      <span>{timed ? "Seconds left in you" : "Reps left in you"}</span>
      {(timed ? SECONDS : REPS).map((label, index) => (
        <button key={label} type="button" aria-pressed={value === index} className={value === index ? "is-on" : ""} onClick={() => onPick(index)}>
          {label}
        </button>
      ))}
    </div>
  );
}
