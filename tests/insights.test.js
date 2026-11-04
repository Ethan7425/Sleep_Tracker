import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeEntry } from "../js/lib/entries.js";
import { dateKey } from "../js/lib/time.js";
import { cycleWakeTimes, morningScore, sleepDebt, splitEntries, weeklyRecap } from "../js/lib/stats.js";

function night(date, sleepStart, durationMinutes, extra = {}) {
  return normalizeEntry({ entryId: date + sleepStart, date, sleepStart, wakeTime: "07:00", durationMinutes, ...extra });
}

const NOW = new Date(2026, 10, 4, 9, 0); // Wed Nov 4 2026

test("sleepDebt weights last night fully and skips unlogged nights", () => {
  const debt = sleepDebt([night("2026-11-03", "23:00", 420)], 480, NOW);
  assert.equal(debt.minutes, 60);
  assert.equal(debt.nights, 1);
  assert.equal(debt.recoveryMinutes, 20);
});

test("older nights count less, and surplus pays debt down", () => {
  const old = sleepDebt([night("2026-10-21", "23:00", 420)], 480, NOW); // 14 days ago
  assert.ok(old.minutes > 0 && old.minutes < 10);

  const paid = sleepDebt([night("2026-11-03", "23:00", 540), night("2026-11-02", "23:00", 420)], 480, NOW);
  assert.equal(paid.minutes, 0);
});

test("naps reduce debt and recovery is capped at an hour", () => {
  const withNap = sleepDebt([
    night("2026-11-03", "23:00", 420),
    normalizeEntry({ entryId: "n", date: "2026-11-03", sleepStart: "14:00", wakeTime: "14:30", durationMinutes: 30, entryType: "nap" })
  ], 480, NOW);
  assert.equal(withNap.minutes, 30);

  const entries = [];
  for (let age = 1; age <= 14; age += 1) {
    const date = new Date(2026, 10, 4 - age);
    entries.push(night(dateKey(date), "23:00", 300));
  }
  const big = sleepDebt(entries, 480, NOW);
  assert.equal(big.nights, 14);
  assert.equal(big.level, "high");
  assert.equal(big.recoveryMinutes, 60);
});

test("morningScore rewards a full, regular, well-rated night", () => {
  const { sleeps } = splitEntries([
    night("2026-11-03", "23:30", 480, { quality: "amazing" }),
    night("2026-11-02", "23:30", 480),
    night("2026-11-01", "23:30", 480)
  ]);
  const result = morningScore(sleeps[0], sleeps, 480);
  assert.equal(result.score, 100);
  assert.equal(result.label, "Great");
});

test("morningScore drops for short, late nights and scales unrated ones", () => {
  const { sleeps } = splitEntries([
    night("2026-11-03", "01:30", 300),
    night("2026-11-02", "23:30", 480),
    night("2026-11-01", "23:30", 480)
  ]);
  const result = morningScore(sleeps[0], sleeps, 480);
  assert.ok(result.score < 50, `score ${result.score}`);
  assert.equal(result.parts[2].points, null);
});

test("weeklyRecap covers last Mon–Sun and compares with the week before", () => {
  const { sleeps } = splitEntries([
    night("2026-10-26", "23:00", 480), // Mon, last week
    night("2026-11-01", "00:00", 420), // Sun, last week
    night("2026-10-20", "23:00", 400), // week before
    night("2026-11-03", "23:00", 480) // this week, excluded
  ]);
  const recap = weeklyRecap(sleeps, 480, NOW);
  assert.equal(recap.weekKey, "2026-10-26");
  assert.equal(recap.count, 2);
  assert.equal(recap.averageMinutes, 450);
  assert.equal(recap.goalHits, 1);
  assert.equal(recap.averageShift, 50);
  assert.equal(recap.best.date, "2026-10-26");
});

test("weeklyRecap is null without data last week", () => {
  assert.equal(weeklyRecap([], 480, NOW), null);
});

test("cycleWakeTimes adds latency plus 90-minute cycles", () => {
  const times = cycleWakeTimes(new Date(2026, 10, 3, 23, 0));
  assert.deepEqual(times.map((item) => item.time.getHours() * 60 + item.time.getMinutes()), [5 * 60 + 15, 6 * 60 + 45, 8 * 60 + 15]);
});
