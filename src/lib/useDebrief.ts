import { useEffect, useState } from "react";
import { ApiError, api } from "../api";
import type { Debrief, Session } from "../types";

const CHECK = 15_000;
const MAX_FAILURES = 5;
const NOT_FOUND = 404;

/** Loads the debrief once a workout is finished, then keeps checking until the watch readings arrive. */
export function useDebrief(session: Session | null, reload: () => Promise<void>): Debrief | null {
  const [debrief, setDebrief] = useState<Debrief | null>(null);
  const id = session && session.status !== "in_progress" ? session.id : "";
  const synced = session?.heart?.syncedAt;

  useEffect(() => {
    if (!id) return;
    let timer = 0;
    let gone = false;
    let failures = 0;

    async function load() {
      const next = await api.debrief(id);
      if (gone) return;
      setDebrief(next);
      if (next.waiting) again();
      else if (!synced) await reload(); // The readings may have arrived since the page loaded.
    }

    function check() {
      if (document.hidden) return again();
      load().catch((err: unknown) => {
        failures++;
        const lost = err instanceof ApiError && err.status === NOT_FOUND;
        if (!lost && failures < MAX_FAILURES) again();
      });
    }

    function again() {
      if (!gone) timer = window.setTimeout(check, CHECK);
    }

    check();
    return () => {
      gone = true;
      window.clearTimeout(timer);
    };
  }, [id, synced, reload]);

  return debrief;
}
