import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "../api";
import type { Overview } from "../types";

/** The plan and the log. The error is empty while it loads. */
export function useOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await api.overview());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setError(err instanceof Error ? err.message : "That did not load.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, error, load };
}
