interface Option<T> {
  value: T;
  text: string;
}

/** Buttons to turn on and off, any number at once. */
export function Choices<T extends string | number>({
  label,
  options,
  picked,
  onChange,
}: {
  label: string;
  options: Option<T>[];
  picked: T[];
  onChange: (picked: T[]) => void;
}) {
  return (
    <div className="choices" role="group" aria-label={label}>
      {options.map(({ value, text }) => {
        const on = picked.includes(value);
        return (
          <button
            key={value}
            type="button"
            aria-pressed={on}
            className={on ? "is-on" : ""}
            onClick={() => onChange(on ? picked.filter((other) => other !== value) : [...picked, value])}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}
