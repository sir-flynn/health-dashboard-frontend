import { useEffect, useRef, useState, type PointerEvent } from "react";

const COMMIT = 90;
const HINT = 24;

/** Drag the sheet sideways to act on it. Buttons and fields are left alone. */
export function useSwipe({ onLeft, onRight }: { onLeft: () => void; onRight?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, y: 0, on: false, moved: 0 });
  const [dx, setDx] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    for (const animation of node.getAnimations()) animation.cancel();
    if (dx === 0) return;
    node.animate([{ transform: `translateX(${dx}px)` }], { duration: 0, fill: "forwards" });
  }, [dx]);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button, input, textarea, summary, dialog")) return;
    drag.current = { x: event.clientX, y: event.clientY, on: true, moved: 0 };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current.on) return;
    const mx = event.clientX - drag.current.x;
    const my = event.clientY - drag.current.y;
    if (Math.abs(my) > Math.abs(mx) && Math.abs(mx) < 16) return;
    drag.current.moved = mx;
    setDx(mx);
  }

  function end(commit: boolean) {
    if (!drag.current.on) return;
    const { moved } = drag.current;
    drag.current.on = false;
    setDx(0);
    if (!commit) return;
    if (moved < -COMMIT) onLeft();
    else if (moved > COMMIT) onRight?.();
  }

  return {
    ref,
    hint: Math.abs(dx) < HINT ? null : dx < 0 ? ("left" as const) : ("right" as const),
    handlers: { onPointerDown, onPointerMove, onPointerUp: () => end(true), onPointerCancel: () => end(false) },
  };
}
