/** The big number under the feed, with what to do now beside it. */
export function Readout({ value, word, detail, onTap }: { value: string | number; word: string; detail: string; onTap?: () => void }) {
  const Box = onTap ? "button" : "div";
  return (
    <Box type={onTap ? "button" : undefined} className="readout" onClick={onTap}>
      <strong className={String(value).length > 4 ? "is-long" : undefined}>{value}</strong>
      <p>
        <b>{word}</b>
        <span>{detail}</span>
      </p>
    </Box>
  );
}
