import assert from "node:assert/strict";
import { test } from "node:test";
import { buildEntryPayload, buildNotes, deriveTimes, normalizeEntry } from "../js/lib/entries.js";

test("legacy sleep rows rebuild start/wake across midnight", () => {
  const { start, wake } = deriveTimes({ date: "2026-01-17", sleepStart: "00:22", wakeTime: "08:32", entryType: "sleep" });
  assert.deepEqual(start, new Date(2026, 0, 18, 0, 22));
  assert.deepEqual(wake, new Date(2026, 0, 18, 8, 32));
});

test("legacy sleep rows starting before midnight wake the next day", () => {
  const { start, wake } = deriveTimes({ date: "2026-01-15", sleepStart: "23:37", wakeTime: "06:50", entryType: "sleep" });
  assert.deepEqual(start, new Date(2026, 0, 15, 23, 37));
  assert.deepEqual(wake, new Date(2026, 0, 16, 6, 50));
});

test("legacy naps stay on their own day", () => {
  const { start, wake } = deriveTimes({ date: "2026-03-02", sleepStart: "10:15", wakeTime: "10:45", entryType: "nap" });
  assert.deepEqual(start, new Date(2026, 2, 2, 10, 15));
  assert.deepEqual(wake, new Date(2026, 2, 2, 10, 45));
});

test("normalizeEntry prefers stored timestamps over derived ones", () => {
  const entry = normalizeEntry({
    entryId: "a",
    date: "2026-11-03",
    sleepStart: "23:00",
    wakeTime: "07:00",
    durationMinutes: 480,
    startAt: "2026-11-03T23:00:00+00:00",
    wakeAt: "2026-11-04T07:00:00+00:00"
  });
  assert.equal(entry.start.toISOString(), "2026-11-03T23:00:00.000Z");
  assert.equal(entry.durationText, "8h 00m");
  assert.equal(entry.entryType, "sleep");
});

test("normalizeEntry rejects rows without a duration", () => {
  assert.equal(normalizeEntry({ durationMinutes: "abc" }), null);
  assert.equal(normalizeEntry(null), null);
});

test("buildEntryPayload computes date, duration and keeps the ID", () => {
  const payload = buildEntryPayload({
    entryId: "fixed",
    entryType: "sleep",
    start: new Date(2026, 10, 4, 0, 15),
    wake: new Date(2026, 10, 4, 7, 45),
    quality: "good",
    reflection: "nice day"
  });
  assert.equal(payload.entryId, "fixed");
  assert.equal(payload.date, "2026-11-03");
  assert.equal(payload.durationMinutes, 450);
  assert.equal(payload.sleepStart, "00:15");
  assert.equal(payload.reflection, "nice day");
});

test("naps never carry a reflection", () => {
  const payload = buildEntryPayload({
    entryType: "nap",
    start: new Date(2026, 10, 4, 14, 0),
    wake: new Date(2026, 10, 4, 14, 20),
    reflection: "should be dropped"
  });
  assert.equal(payload.reflection, "");
  assert.equal(payload.date, "2026-11-04");
  assert.ok(payload.entryId);
});

test("buildNotes formats tags before the note", () => {
  assert.equal(buildNotes(["stress", "caffeine"], "woke once"), "tags: stress, caffeine | woke once");
  assert.equal(buildNotes([], ""), "");
});
