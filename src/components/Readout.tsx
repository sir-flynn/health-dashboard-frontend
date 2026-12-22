/** The big number under the feed, with what to do now beside it. */
export function Readout({ value, word, detail }: { value: string | number; word: string; detail: string }) {
  return (
    <div className="readout">
      <strong className={String(value).length > 4 ? "is-long" : undefined}>{value}</strong>
      <p>
        <b>{word}</b>
        <span>{detail}</span>
      </p>
    </div>
  );
}
