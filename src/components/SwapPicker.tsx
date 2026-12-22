import type { SwapOption } from "../types";

export function SwapPicker({ options, current, busy, onSwap }: { options: SwapOption[]; current: string; busy: boolean; onSwap: (id: string) => void }) {
  return (
    <section className="which">
      <h2>Which one are you using?</h2>
      <div className="swap" role="group" aria-label="Which one are you using?">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === current}
            className={option.id === current ? "is-on" : ""}
            disabled={busy}
            onClick={() => {
              if (option.id !== current) onSwap(option.id);
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}
