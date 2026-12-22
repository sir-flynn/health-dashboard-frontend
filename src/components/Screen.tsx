import { useEffect, useRef, type ReactNode } from "react";

/** A full-screen layer for doing a set. Open it from a tap. While locked, there is no way out but its own buttons. */
export function Screen({
  title,
  detail,
  locked = false,
  onClose,
  children,
}: {
  title: string;
  detail: string;
  locked?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
    // A dialog cannot go full screen itself, so its content does. iPhone Safari cannot do either.
    body.current!.requestFullscreen?.().catch(() => undefined);
    return () => {
      leaveFullscreen();
    };
  }, []);

  /** The browser can force a dialog shut on repeated Back presses. Content left full screen would then sit behind the dialog. */
  function reopen() {
    dialog.current?.showModal();
    leaveFullscreen();
  }

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!locked) onClose();
      }}
      onClose={() => {
        if (locked) reopen();
        else onClose();
      }}
    >
      <div ref={body} className="screen">
        <header className="topbar">
          <div>
            <strong>{title}</strong>
            <p className="quiet">{detail}</p>
          </div>
          {locked ? null : (
            <button type="button" className="text" onClick={onClose}>
              Close
            </button>
          )}
        </header>
        {children}
      </div>
    </dialog>
  );
}

function leaveFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
}
