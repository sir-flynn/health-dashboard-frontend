/** One repeat of the water picture, in pixels. The styles use the same width. */
const REPEAT = 780;

/** Dark water. The first layer passes under the boat. The swell and the patches move by themselves, so the sea never looks like a still picture. */
export function Sea({ travelled }: { travelled: number }) {
  const offset = ((travelled % REPEAT) + REPEAT) % REPEAT;
  return (
    <div className="sea">
      <div className="sea-water" style={{ transform: `translateX(${-offset}px)` }} />
      <div className="sea-swell" />
      <div className="sea-patches" />
    </div>
  );
}
