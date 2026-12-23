import { useEffect, useRef } from "react";
import { NoteField } from "./NoteField";

/** The lift's note, to write during a rest. It is the same note as on the page behind. */
export function SetNote({ value, open, onOpen, onChange }: { value: string; open: boolean; onOpen: () => void; onChange: (note: string) => void }) {
  const field = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) field.current?.scrollIntoView({ block: "end" });
  }, [open]);

  if (!open) {
    return (
      <button type="button" className="text" onClick={onOpen}>
        {value ? "Change your note" : "Add a note"}
      </button>
    );
  }
  return (
    <div ref={field}>
      <NoteField label="Note on this exercise" hint="How it felt, or what to change" value={value} onChange={onChange} />
    </div>
  );
}
