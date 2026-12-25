import assert from "node:assert/strict";
import { test } from "node:test";
import { addWeeks, currentWeek, isTimezone, isWeek, mondayOf } from "../lib/week.ts";
import { categoryKey } from "../lib/categories.ts";
import { safePath } from "../lib/path.ts";

test("weeks start on Monday", () => {
  assert.equal(mondayOf("2026-12-25"), "2026-12-21");
  assert.equal(mondayOf("2026-12-21"), "2026-12-21");
  assert.equal(mondayOf("2026-12-27"), "2026-12-21");
  assert.equal(mondayOf("2027-01-01"), "2026-12-28");
});
test("the current week follows the group's timezone", () => {
  const sundayNightInLA = new Date("2026-12-28T05:00:00Z");
  assert.equal(currentWeek("America/Los_Angeles", sundayNightInLA), "2026-12-21");
  assert.equal(currentWeek("Europe/London", sundayNightInLA), "2026-12-28");
});
test("week arithmetic and validation", () => {
  assert.equal(addWeeks("2026-12-28", 1), "2027-01-04");
  assert.equal(addWeeks("2026-03-09", -1), "2026-03-02");
  assert.ok(isWeek("2026-12-21"));
  for (const bad of ["2026-12-22", "2026-02-30", "nope", undefined, ["2026-12-21"]]) assert.ok(!isWeek(bad));
  assert.ok(isTimezone("Europe/Paris"));
  assert.ok(!isTimezone("Mars/Base"));
});
test("custom categories share one colour key", () => {
  assert.equal(categoryKey("Side project"), "side-project");
  assert.equal(categoryKey("Guitar"), "custom");
});
test("redirects stay on this site", () => {
  assert.equal(safePath("/join/abc-_1"), "/join/abc-_1");
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", null, "javascript:x"]) assert.equal(safePath(bad), "/");
});
