import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bedtimeToMinutes,
  formatCompact,
  formatDuration,
  formatSigned,
  minutesToClock,
  nextOccurrence,
  parseDateTimeLocal,
  sleepLogDate,
  toDateTimeLocalValue,
  toLocalIso
} from "../js/lib/time.js";

test("sleepLogDate assigns after-midnight starts to the previous night", () => {
  assert.equal(sleepLogDate(new Date(2026, 10, 4, 0, 30)), "2026-11-03");
  assert.equal(sleepLogDate(new Date(2026, 10, 3, 23, 30)), "2026-11-03");
  assert.equal(sleepLogDate(new Date(2026, 10, 3, 14, 0)), "2026-11-03");
});

test("bedtimeToMinutes keeps late bedtimes next to each other", () => {
  assert.equal(bedtimeToMinutes("00:30") - bedtimeToMinutes("23:30"), 60);
  assert.equal(bedtimeToMinutes("nonsense"), null);
});

test("minutesToClock wraps around midnight both ways", () => {
  assert.equal(minutesToClock(24 * 60 + 15), "00:15");
  assert.equal(minutesToClock(-30), "23:30");
});

test("duration formatting", () => {
  assert.equal(formatDuration(425), "7h 05m");
  assert.equal(formatCompact(60), "1h");
  assert.equal(formatCompact(-75), "1h 15m");
  assert.equal(formatSigned(-30), "−30m");
  assert.equal(formatSigned(90), "+1h 30m");
});

test("nextOccurrence is always strictly in the future", () => {
  const now = new Date(2026, 10, 3, 22, 0);
  assert.deepEqual(nextOccurrence(now, "08:00"), new Date(2026, 10, 4, 8, 0));
  assert.deepEqual(nextOccurrence(now, "23:00"), new Date(2026, 10, 3, 23, 0));
});

test("toLocalIso round-trips to the same instant", () => {
  const date = new Date(2026, 10, 3, 23, 41, 0);
  const iso = toLocalIso(date);
  assert.match(iso, /^2026-11-03T23:41:00[+-]\d{2}:\d{2}$/);
  assert.equal(new Date(iso).getTime(), date.getTime());
});

test("datetime-local values round-trip", () => {
  const date = new Date(2026, 0, 5, 6, 50);
  assert.deepEqual(parseDateTimeLocal(toDateTimeLocalValue(date)), date);
  assert.equal(parseDateTimeLocal(""), null);
});

test("formatShort drops the hours under an hour", async () => {
  const { formatShort } = await import("../js/lib/time.js");
  assert.equal(formatShort(22), "22m");
  assert.equal(formatShort(65), "1h 05m");
});
