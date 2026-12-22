import { pasteText, type ShortcutPart } from "../lib/shortcutParts";
import { CopyField } from "./CopyField";

/** The text to paste for one search, and a picture of it once the variables are in. */
export function ShortcutText({ part }: { part: ShortcutPart }) {
  return (
    <>
      <CopyField label="Text to paste" value={pasteText(part)} />
      <figure className="finished">
        <figcaption>When finished, your Text box should look like this:</figcaption>
        {part.fields.map((field) => (
          <p key={field.heading}>
            {field.heading} <span>{field.detail}</span>
          </p>
        ))}
      </figure>
    </>
  );
}
