import { useId } from "react";

export function NoteField({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="note">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={3} maxLength={2000} placeholder={hint} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
