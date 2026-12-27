import { useState } from "react";

const PEEK = 5000;

/** Shows something else for a few seconds after a tap. A second tap ends it. */
export function usePeek(now: number): [boolean, () => void] {
  const [until, setUntil] = useState(0);
  const peeking = now < until;
  return [peeking, () => setUntil(peeking ? 0 : Date.now() + PEEK)];
}
