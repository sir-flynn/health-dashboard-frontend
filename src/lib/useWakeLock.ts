import { useEffect } from "react";

/** Keeps the screen on for as long as the page is open. Timers and sound stop when the phone locks. */
export function useWakeLock() {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let asking = false;
    let gone = false;

    async function request() {
      if (asking || (lock && !lock.released) || document.visibilityState !== "visible") return;
      asking = true;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (gone) void lock.release();
      } catch {
        // Refused on low battery, or just after coming back to the app. The next tap asks again.
      } finally {
        asking = false;
      }
    }

    const ask = () => void request();
    ask();
    document.addEventListener("visibilitychange", ask);
    document.addEventListener("pointerdown", ask);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", ask);
      document.removeEventListener("pointerdown", ask);
      void lock?.release();
    };
  }, []);
}
