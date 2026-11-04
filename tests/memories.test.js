import assert from "node:assert/strict";
import { test } from "node:test";
import { buildNotes, normalizeEntry, parseNotes } from "../js/lib/entries.js";
import { chronotype, monthlyReport, moodSummary, onThisDay } from "../js/lib/insights.js";
import { splitEntries } from "../js/lib/stats.js";
import { addDays, dateKey } from "../js/lib/time.js";

function night(date, sleepStart, durationMinutes, extra = {}) {
  return normalizeEntry({ entryId: `${date}-${sleepStart}`, date, sleepStart, wakeTime: "07:00", durationMinutes, ...extra });
}

test("notes round-trip mood, tags and free text", () => {
  const notes = buildNotes(["stress"], "woke once", "anxious");
  assert.equal(notes, "mood: anxious | tags: stress | woke once");
  assert.deepEqual(parseNotes(notes), { mood: "anxious", tags: ["stress"], note: "woke once" });
  assert.deepEqual(parseNotes("tags: caffeine"), { mood: "", tags: ["caffeine"], note: "" });
  assert.equal(normalizeEntry({ durationMinutes: 400, notes }).mood, "anxious");
});

test("moodSummary compares each mood with the overall average", () => {
  const { sleeps } = splitEntries([
    night("2026-10-01", "23:00", 480, { notes: "mood: calm", quality: "good" }),
    night("2026-10-02", "23:00", 480, { notes: "mood: calm", quality: "amazing" }),
    night("2026-10-03", "23:00", 360, { notes: "mood: anxious" }),
    night("2026-10-04", "23:00", 360, { notes: "mood: anxious", quality: "bad" }),
    night("2026-10-05", "23:00", 420, { notes: "mood: sad" })
  ]);
  const summary = moodSummary(sleeps);
  assert.equal(summary.tracked, 5);
  assert.deepEqual(summary.rows.map((row) => row.value), ["calm", "anxious"]);
  assert.equal(summary.rows[0].deltaMinutes, 60);
  assert.equal(summary.rows[1].deltaMinutes, -60);
  assert.equal(summary.rows[0].quality, 3.5);
  assert.equal(moodSummary(splitEntries([night("2026-10-01", "23:00", 400)]).sleeps), null);
});

test("chronotype needs enough free and work nights", () => {
  const result = chronotype([night("2026-10-30", "00:00", 480)], new Date(2026, 10, 4));
  assert.equal(result.ready, false);
  assert.equal(result.freeNights, 1);
});

test("chronotype estimates a night type from late weekend sleep", () => {
  const now = new Date(2026, 10, 4);
  const entries = [];
  for (let day = 1; day <= 28; day += 1) {
    const date = addDays(now, -day);
    const free = [5, 6].includes(date.getDay());
    entries.push(night(dateKey(date), free ? "02:00" : "23:30", free ? 540 : 450));
  }
  const result = chronotype(splitEntries(entries).sleeps, now);
  assert.equal(result.ready, true);
  assert.equal(result.type, "late");
  assert.ok(result.socialJetlagMinutes >= 150, `jetlag ${result.socialJetlagMinutes}`);
  assert.equal(result.midSleep, "05:58");
  assert.equal(result.naturalBedtime, "02:00");
});

test("monthlyReport summarises last calendar month", () => {
  const entries = [
    night("2026-10-05", "23:00", 480, { notes: "mood: calm | tags: workout", reflection: "short" }),
    night("2026-10-06", "23:00", 420, { notes: "tags: workout, caffeine", reflection: "a much longer reflection about the day" }),
    night("2026-10-07", "23:00", 450),
    night("2026-11-02", "23:00", 300)
  ];
  const report = monthlyReport(entries, 480, new Date(2026, 10, 2));
  assert.equal(report.monthKey, "2026-10");
  assert.equal(report.nights, 3);
  assert.equal(report.averageMinutes, 450);
  assert.equal(report.goalHits, 1);
  assert.equal(report.daysInMonth, 31);
  assert.deepEqual(report.topTags[0], { value: "workout", count: 2 });
  assert.equal(report.topMood.value, "calm");
  assert.equal(report.journalEntries, 2);
  assert.equal(report.highlight.date, "2026-10-06");
  assert.equal(report.bestWeek.averageMinutes, 450);
  assert.equal(monthlyReport([], 480, new Date(2026, 10, 2)), null);
});

test("onThisDay finds week, month and year-old entries", () => {
  const reflections = [
    night("2026-10-27", "23:00", 450, { reflection: "week" }),
    night("2026-10-04", "23:00", 450, { reflection: "month, a day off" }),
    night("2025-11-03", "23:00", 450, { reflection: "year" })
  ];
  const memories = onThisDay(reflections, new Date(2026, 10, 4, 9));
  assert.deepEqual(memories.map((memory) => [memory.label, memory.entry.reflection]), [
    ["A week ago", "week"],
    ["A month ago", "month, a day off"],
    ["A year ago", "year"]
  ]);
  assert.deepEqual(onThisDay([], new Date()), []);
});
