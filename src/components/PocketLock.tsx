import { useEffect, useRef, useState } from "react";

const HOLD_MS = 900;

/** A black layer that ignores touches. The screen has to stay on, because a locked phone cannot vibrate from a web page. */
export function PocketLock({ finished, onUnlock }: { finished: boolean; onUnlock: () => void }) {
  const timer = useRef(0);
  const [holding, setHolding] = useState(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function release() {
    window.clearTimeout(timer.current);
    setHolding(false);
  }

  return (
    <div className="pocket">
      <p>{finished ? "Set done." : "Put it in your pocket. Do not press the power button."}</p>
      <button
        type="button"
        className={holding ? "is-holding" : ""}
        onPointerDown={() => {
          setHolding(true);
          timer.current = window.setTimeout(onUnlock, HOLD_MS);
        }}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key === "Enter") onUnlock();
        }}
      >
        Hold to unlock
      </button>
    </div>
  );
}
