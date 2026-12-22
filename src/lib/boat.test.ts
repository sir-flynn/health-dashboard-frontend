import assert from "node:assert/strict";
import { test } from "node:test";
import type { Tempo } from "../types.ts";
import { heading, holdCourse, IN_VIEW, lean, lineY, repCourse, SPEED } from "./course.ts";
import { bowWave, spray } from "./spray.ts";
import { churn, flecks, power, ribbon, spread, STERN, wakePoints } from "./wake.ts";

const tempo: Tempo = { first: "lift", lift: 1.5, top: 0.5, lower: 2.5, rest: 0.5 };
const course = repCourse(tempo, 3);
const box = { width: 390, height: 400, boatX: 130 };
const wakeAt = (now: number) => wakePoints(course, now, heading(course, now, box), box);

test("the boat works hardest on the drive and not at all on the level", () => {
  assert.ok(power(course, 0.75) > power(course, 3.25));
  assert.equal(power(course, 1.75), 0);
  assert.equal(power(holdCourse, 9), 0);
});

test("the boat turns smoothly and leans only while it turns", () => {
  for (let now = 0; now < 15; now += 1 / 60) {
    assert.ok(Math.abs(heading(course, now + 1 / 60, box) - heading(course, now, box)) < 7);
  }
  assert.ok(lean(course, 0.05, box) < 0);
  assert.ok(lean(course, 1.5, box) > 0);
  assert.equal(lean(holdCourse, 9, box), 0);
});

test("the wake starts at the propellers and joins the line the boat took", () => {
  const now = 5.8;
  const points = wakeAt(now);
  assert.ok(Math.abs(Math.hypot(points[0].x - box.boatX, points[0].y - lineY(course(now), box)) - STERN) < 0.001);
  const old = points.at(-10)!;
  assert.ok(Math.abs(old.y - lineY(course(now + (old.x - box.boatX) / SPEED), box)) < 0.001);
  assert.ok(points.every((point, index) => index === 0 || point.age > points[index - 1].age));
});

test("there is no wake until the boat sets off", () => {
  assert.deepEqual(wakeAt(IN_VIEW), []);
  assert.ok(wakeAt(IN_VIEW + 1).at(-1)!.x > box.boatX - STERN - SPEED - 1);
});

test("foam spreads and settles with age, and hard work makes more of it", () => {
  const point = { x: 0, y: 0, sideX: 0, sideY: 1, age: 0.2, begun: 9, power: 0, seed: 4 };
  assert.ok(spread({ ...point, age: 2 }) > spread(point));
  assert.ok(spread({ ...point, power: 1 }) > spread(point));
  assert.ok(churn({ ...point, power: 1 }) > churn(point));
  assert.equal(churn({ ...point, age: 3 }), 0);
  const count = (path: string) => path.split("M").length;
  assert.ok(count(flecks(wakeAt(6.4))) > count(flecks(wakePoints(holdCourse, 6.4, 90, box))));
  assert.equal(ribbon([point], spread), "");
});

test("the same moment always gives the same picture", () => {
  assert.equal(flecks(wakeAt(7.1)), flecks(wakeAt(7.1)));
  assert.equal(spray(7.1, 1), spray(7.1, 1));
});

test("no water is thrown ahead of the bow", () => {
  for (let now = 0; now < 3; now += 0.05) {
    const ahead = [...spray(now, 1).matchAll(/M[\d.-]+ ([\d.-]+)/g), ...bowWave(now, 1).matchAll(/M[\d.-]+ ([\d.-]+)/g)];
    assert.ok(ahead.every(([, y]) => Number(y) > -60));
  }
});
