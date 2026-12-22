/** What to do about each problem that has come up while building the Shortcut. */
const PROBLEMS: { says: string; fix: string }[] = [
  {
    says: "It asks to share a lot of health items",
    fix: "That is your heart rate for the last 4 days. Check the address is this site, then tap Always Allow.",
  },
  {
    says: "It says sharing that many is not allowed",
    fix: "Open Settings, then Apps, then Shortcuts, then Advanced. Turn on Allow Sharing Large Amounts of Data. It covers all your shortcuts, so only add ones you trust.",
  },
  {
    says: "It says nothing arrived, or no readings arrived",
    fix: "In Get Contents of URL, set Request Body to JSON. The right side of the report field has to be the Text bubble, not a typed word. Each line in your Text box needs its own bubble too.",
  },
  {
    says: "It says dates must be ISO 8601",
    fix: "Tap the Start Date bubble. Set Date Format to ISO 8601 and turn on the time.",
  },
  {
    says: "It says there is nothing new",
    fix: "The readings arrived, but none are from a workout logged here, or they are already saved. Readings only match a workout you did with this app open.",
  },
  {
    says: "It does not run after a workout",
    fix: "Unlock your phone and run the shortcut yourself. In the automation, check that Run Immediately is on.",
  },
];

export function ShortcutHelp() {
  return (
    <details>
      <summary>If something goes wrong</summary>
      <dl className="problems">
        {PROBLEMS.map(({ says, fix }) => (
          <div key={says}>
            <dt>{says}</dt>
            <dd>{fix}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
