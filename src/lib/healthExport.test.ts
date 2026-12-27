import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32, deflateRawSync } from "node:zlib";
import { forSession, readExport } from "./healthExport.ts";

process.env.TZ = "UTC"; // The day of a reading depends on where the phone is.

/** The shape of a real export: a folder, the document copy first, then the data. */
function zip(files: Record<string, string>): Blob {
  const parts: Buffer[] = [];
  const list: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text);
    const packed = deflateRawSync(raw);
    const label = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(label.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(crc32(raw), 16);
    entry.writeUInt32LE(packed.length, 20);
    entry.writeUInt32LE(raw.length, 24);
    entry.writeUInt16LE(label.length, 28);
    entry.writeUInt32LE(offset, 42);
    parts.push(local, label, packed);
    list.push(entry, label);
    offset += 30 + label.length + packed.length;
  }
  const directory = Buffer.concat(list);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Blob([Buffer.concat([...parts, directory, end])]);
}

const XML = `<?xml version="1.0"?>
<HealthData locale="en_GB">
 <Record type="HKQuantityTypeIdentifierBodyMass" sourceName="Scales" unit="lb" creationDate="2026-11-14 06:00:00 +0000" startDate="2026-11-14 06:00:00 +0000" endDate="2026-11-14 06:00:00 +0000" value="176.37"/>
 <Record type="HKQuantityTypeIdentifierHeartRate" unit="count/min" startDate="2025-01-01 08:00:00 +0000" endDate="2025-01-01 08:00:00 +0000" value="70"/>
 <Record type="HKQuantityTypeIdentifierHeartRate" unit="count/min" startDate="2026-11-14 03:00:00 +0000" endDate="2026-11-14 03:00:00 +0000" value="50"/>
 <Record type="HKQuantityTypeIdentifierHeartRate" sourceName="Watch" unit="count/min" startDate="2026-11-14 08:00:05 +0000" endDate="2026-11-14 08:00:05 +0000" value="112">
  <MetadataEntry key="HKMetadataKeyHeartRateMotionContext" value="0"/>
 </Record>
 <Record type="HKQuantityTypeIdentifierRestingHeartRate" unit="count/min" startDate="2026-11-14 00:10:00 +0000" endDate="2026-11-14 20:00:00 +0000" value="61"/>
 <Record type="HKCategoryTypeIdentifierSleepAnalysis" startDate="2026-11-13 23:00:00 +0000" endDate="2026-11-14 06:00:00 +0000" value="HKCategoryValueSleepAnalysisAsleepCore"/>
 <Record type="HKCategoryTypeIdentifierSleepAnalysis" startDate="2026-11-13 22:00:00 +0000" endDate="2026-11-14 06:30:00 +0000" value="HKCategoryValueSleepAnalysisInBed"/>
 <Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="30" durationUnit="min" totalDistance="3.1" totalDistanceUnit="mi" startDate="2024-05-05 09:00:00 +0100" endDate="2024-05-05 09:31:00 +0100"/>
 <Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="28.5" durationUnit="min" startDate="2026-11-14 02:30:00 +0000" endDate="2026-11-14 03:30:00 +0000">
  <WorkoutStatistics type="HKQuantityTypeIdentifierDistanceWalkingRunning" startDate="2026-11-14 02:30:00 +0000" sum="5.02" unit="km"/>
 </Workout>
 <Workout workoutActivityType="HKWorkoutActivityTypeTraditionalStrengthTraining" duration="45" durationUnit="min" startDate="2026-11-14 07:46:00 +0000" endDate="2026-11-14 08:34:00 +0000">
  <WorkoutStatistics type="HKQuantityTypeIdentifierActiveEnergyBurned" startDate="2026-11-14 07:46:00 +0000" sum="1255.2" unit="kJ"/>
 </Workout>
</HealthData>`;

const since = Date.parse("2026-10-01T00:00:00Z") / 1000;
const at = (clock: string) => Date.parse(`2026-11-14T${clock}Z`) / 1000;

test("a Health export is read and cut down to one session", async () => {
  const file = zip({ "apple_health_export/export_cda.xml": "<nothing/>", "apple_health_export/export.xml": XML });
  const data = await readExport(file, since, () => {});
  assert.equal(data.heart.length, 2);
  assert.deepEqual(data.runs.map(({ start, metres, seconds }) => [start, Math.round(metres), seconds]), [
    ["2024-05-05T09:00:00+01:00", 4989, 1800],
    ["2026-11-14T02:30:00+00:00", 5020, 1710],
  ]);
  const session = { id: "a", title: "Upper", date: "2026-11-14", from: at("07:45:00"), to: at("08:30:00") };
  const sync = forSession(data, session)!;
  assert.deepEqual(sync.heart, { times: "2026-11-14T08:00:05+00:00", values: "112" });
  assert.equal(sync.resting.values, "61");
  assert.ok(Math.abs(Number(sync.weight.values) - 80) < 0.01);
  assert.equal(sync.sleep.length, 1);
  assert.equal(sync.workouts[0].type, "TraditionalStrengthTraining");
  assert.ok(Math.abs(sync.workouts[0].kcal - 300) < 0.01);
  assert.equal(forSession(data, { id: "b", title: "", date: "2026-12-14", from: at("08:00:00") - 5 * 86400, to: at("09:00:00") - 5 * 86400 }), null);
  assert.equal(forSession(data, { id: "c", title: "", date: "2026-11-14" })!.heart.values, "112");
});

test("the wrong file is refused", async () => {
  await assert.rejects(readExport(new Blob(["hello"]), since, () => {}), /not a zip/);
  await assert.rejects(readExport(zip({ "photos/one.txt": "hi" }), since, () => {}), /not a Health export/);
});
