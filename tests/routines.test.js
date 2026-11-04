import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_ROUTINES, countWords, linesToList, normalizeRoutines, pickFresh, recentLimit } from "../js/lib/routines.js";

test("normalizeRoutines fills missing parts from defaults", () => {
  const routines = normalizeRoutines({ night: { minWords: 999, prompts: ["  One  ", "", "Two"] } });
  assert.equal(routines.night.minWords, 100);
  assert.deepEqual(routines.night.prompts, ["One", "Two"]);
  assert.deepEqual(routines.morning.tasks, DEFAULT_ROUTINES.morning.tasks);
  assert.equal(routines.night.enabled, true);
});

test("normalizeRoutines keeps explicit empty lists and disabled flags", () => {
  const routines = normalizeRoutines({ night: { stretches: [], enabled: false }, morning: { exerciseCount: "3" } });
  assert.deepEqual(routines.night.stretches, []);
  assert.equal(routines.night.enabled, false);
  assert.equal(routines.morning.exerciseCount, 3);
});

test("linesToList and countWords", () => {
  assert.deepEqual(linesToList("a\n\n  b  \n"), ["a", "b"]);
  assert.equal(countWords("  it was a   good day "), 5);
  assert.equal(countWords(""), 0);
});

test("pickFresh avoids recent items until it has to repeat", () => {
  const items = ["a", "b", "c"];
  for (let run = 0; run < 20; run += 1) {
    assert.equal(pickFresh(items, ["a", "b"]), "c");
  }
  assert.ok(items.includes(pickFresh(items, items)));
  assert.equal(pickFresh([], []), "");
});

test("recentLimit leaves room for randomness", () => {
  assert.equal(recentLimit(35), 32);
  assert.equal(recentLimit(2), 0);
  assert.equal(recentLimit(100), 40);
});
