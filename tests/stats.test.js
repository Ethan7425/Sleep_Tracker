import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeEntry } from "../js/lib/entries.js";
import { bedtimeFor, countStreak, heatmapLevel, isLastNightMissing, napSummary, splitEntries, weekSummary } from "../js/lib/stats.js";

function night(date, sleepStart, wakeTime, durationMinutes, extra = {}) {
  return normalizeEntry({ entryId: date, date, sleepStart, wakeTime, durationMinutes, ...extra });
}

test("weekSummary averages the 7 newest nights and compares with the 7 before", () => {
  const entries = [];
  for (let day = 1; day <= 14; day += 1) {
    const date = `2026-10-${String(day).padStart(2, "0")}`;
    entries.push(night(date, "23:30", "07:30", day > 7 ? 480 : 420));
  }
  const { sleeps } = splitEntries(entries);
  const summary = weekSummary(sleeps, 480);

  assert.equal(summary.count, 7);
  assert.equal(summary.averageMinutes, 480);
  assert.equal(summary.debtMinutes, 0);
  assert.equal(summary.goalHits, 7);
  assert.equal(summary.typicalBedtime, "23:30");
  assert.equal(summary.regularity, "Stable");
  assert.equal(summary.trends.duration, 60);
});

test("weekSummary averages bedtimes across midnight", () => {
  const { sleeps } = splitEntries([
    night("2026-10-01", "23:30", "07:00", 450),
    night("2026-10-02", "00:30", "08:00", 450)
  ]);
  assert.equal(weekSummary(sleeps, 480).typicalBedtime, "00:00");
});

test("weekSummary returns null with no nights", () => {
  assert.equal(weekSummary([], 480), null);
});

test("countStreak counts back from today, or yesterday if today isn't logged", () => {
  const today = new Date(2026, 10, 4, 9, 0);
  assert.equal(countStreak(new Set(["2026-11-03", "2026-11-02", "2026-10-31"]), today), 2);
  assert.equal(countStreak(new Set(["2026-11-04", "2026-11-03"]), today), 2);
  assert.equal(countStreak(new Set(["2026-11-01"]), today), 0);
});

test("isLastNightMissing", () => {
  const now = new Date(2026, 10, 4, 8, 0);
  assert.equal(isLastNightMissing(splitEntries([night("2026-11-03", "23:30", "07:30", 480)]).sleeps, now), false);
  assert.equal(isLastNightMissing(splitEntries([night("2026-11-01", "23:30", "07:30", 480)]).sleeps, now), true);
});

test("napSummary splits today from the rest of the week", () => {
  const nap = (date, minutes) => normalizeEntry({ entryId: date + minutes, date, sleepStart: "14:00", wakeTime: "14:30", durationMinutes: minutes, entryType: "nap" });
  const { naps } = splitEntries([nap("2026-11-04", 20), nap("2026-11-02", 30), nap("2026-10-20", 40)]);
  const summary = napSummary(naps, new Date(2026, 10, 4, 18, 0));
  assert.equal(summary.todayMinutes, 20);
  assert.equal(summary.weekCount, 2);
  assert.equal(summary.weekMinutes, 50);
});

test("bedtimeFor subtracts the goal from the wake time", () => {
  assert.equal(bedtimeFor("08:00", 480), "00:00");
  assert.equal(bedtimeFor("06:30", 450), "23:00");
});

test("heatmapLevel buckets", () => {
  assert.equal(heatmapLevel(0, 480), 0);
  assert.equal(heatmapLevel(290, 480), 1);
  assert.equal(heatmapLevel(400, 480), 2);
  assert.equal(heatmapLevel(450, 480), 3);
  assert.equal(heatmapLevel(480, 480), 4);
});
