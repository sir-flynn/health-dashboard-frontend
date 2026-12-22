import { useEffect, useRef } from "react";

const SLOW = 250;

/** Calls back with the time now: on every frame while something moves, otherwise four times a second. */
export function useClock(smooth: boolean, onTick: (now: number) => void) {
  const callback = useRef(onTick);
  callback.current = onTick;

  useEffect(() => {
    const tick = () => callback.current(Date.now());
    if (!smooth) {
      const timer = window.setInterval(tick, SLOW);
      return () => window.clearInterval(timer);
    }
    let frame = requestAnimationFrame(function run() {
      frame = requestAnimationFrame(run);
      tick();
    });
    return () => cancelAnimationFrame(frame);
  }, [smooth]);
}
