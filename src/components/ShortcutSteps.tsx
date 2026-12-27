import { HEART, OTHERS } from "../lib/shortcutParts";
import { CopyField } from "./CopyField";
import { ShortcutHelp } from "./ShortcutHelp";
import { ShortcutText } from "./ShortcutText";

/** How to build the Shortcut that sends each new workout. Apple has no way to install one from a web page. */
export function ShortcutSteps({ syncKey }: { syncKey: string }) {
  return (
    <section>
      <h2>Send new workouts by themselves</h2>
      <p className="quiet">
        You build a small shortcut on your iPhone, once. Start with heart rate, which matters most, and add the others later if you like.
      </p>
      {window.location.protocol === "https:" ? null : <p className="error">Your phone cannot reach this copy. Do this from the address of your own site once it is online.</p>}

      <h3>1. Find your heart rate</h3>
      <ol className="steps">
        <li>In Shortcuts, tap + to make a new shortcut.</li>
        <li>Search for <b>Find Health Samples</b> and add it. Set the type to Heart Rate.</li>
        <li>Add a filter: Start Date, is in the last, 4 days. Leave Limit off.</li>
      </ol>

      <h3>2. Put it into text</h3>
      <ol className="steps">
        <li>Add the <b>Text</b> action and paste this in:</li>
      </ol>
      <ShortcutText part={HEART} />
      <ol className="steps" start={2}>
        <li>Tap at the end of the first line. Above the keyboard, tap <b>Health Samples</b>. A coloured bubble appears.</li>
        <li>Tap that bubble and choose <b>Start Date</b>. Set Date Format to <b>ISO 8601</b> and turn on the time.</li>
        <li>Tap at the end of the second line and tap <b>Health Samples</b> again. Tap the new bubble and choose <b>Value</b>.</li>
      </ol>

      <h3>3. Send it</h3>
      <ol className="steps">
        <li>Add <b>Get Contents of URL</b> and paste the address. Tap the arrow on it to show more, and set Method to <b>POST</b>.</li>
        <li>Under Headers, add one. On the left type <b>X-Sync-Key</b>, and on the right paste the key.</li>
        <li>Set Request Body to JSON and add a Text field. On the left type <b>report</b>. On the right, tap <b>Text</b> above the keyboard.</li>
        <li>Add <b>Show Notification</b>. Clear its words and tap <b>Contents of URL</b> above the keyboard.</li>
        <li>Press play and allow everything it asks for. The message should say how many heart rate readings arrived.</li>
      </ol>
      <CopyField label="Address" value={`${window.location.origin}/api/apple-health/sync`} />
      <CopyField label="Key" value={syncKey} />
      <p className="quiet">The key can add readings and nothing else, so it cannot open your log. Only what surrounds a gym session is kept, and your runs if you add them below.</p>

      <h3>4. Make it automatic</h3>
      <ol className="steps">
        <li>In the Automation tab, tap + and choose <b>Apple Watch Workout</b>.</li>
        <li>Choose Ends and Run Immediately, then pick your shortcut.</li>
      </ol>
      <p className="quiet">
        Health is locked while your phone is locked. If a workout does not arrive, unlock your phone and run the shortcut yourself within 4 days. Running it twice does no harm.
      </p>

      <ShortcutHelp />

      <h3>Later: add the others</h3>
      <p className="quiet">
        For each one, add another Find Health Samples and another Text, both above Get Contents of URL. Fill them in the same way. Then tap the report field, and add the new Text after the one already there.
      </p>
      {OTHERS.map((part) => (
        <details key={part.search}>
          <summary>{part.search}</summary>
          {part.extra ? <p>{part.extra}</p> : null}
          <ShortcutText part={part} />
        </details>
      ))}
    </section>
  );
}
