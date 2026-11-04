import {
  addDays,
  clockTime,
  dateKey,
  formatDuration,
  minutesBetween,
  parseDateKey,
  parseTimestamp,
  sleepLogDate,
  toLocalIso,
  withClockTime
} from "./time.js";

export const QUALITIES = {
  bad: { label: "Bad", emoji: "😴" },
  meh: { label: "Meh", emoji: "😐" },
  good: { label: "Good", emoji: "🙂" },
  amazing: { label: "Amazing", emoji: "🔥" }
};

export const TAGS = [
  { value: "workout", label: "Workout" },
  { value: "late-screen", label: "Late screen" },
  { value: "stress", label: "Stress" },
  { value: "caffeine", label: "Caffeine" },
  { value: "woke-up", label: "Woke up" }
];

// Picked (optionally) in the night routine. Stored inside the notes text
// as "mood: calm", so the sheet doesn't need another column.
export const MOODS = [
  { value: "calm", label: "Calm", emoji: "😌" },
  { value: "happy", label: "Happy", emoji: "😊" },
  { value: "grateful", label: "Grateful", emoji: "🙏" },
  { value: "energized", label: "Energized", emoji: "⚡" },
  { value: "tired", label: "Tired", emoji: "🥱" },
  { value: "anxious", label: "Anxious", emoji: "😟" },
  { value: "stressed", label: "Stressed", emoji: "😣" },
  { value: "sad", label: "Sad", emoji: "😔" }
];

export function moodText(value) {
  const mood = MOODS.find((item) => item.value === value);
  return mood ? `${mood.emoji} ${mood.label}` : "";
}

export const QUALITY_RANK = { bad: 1, meh: 2, good: 3, amazing: 4 };

export function qualityText(value, fallback = "") {
  const quality = QUALITIES[value];
  return quality ? `${quality.emoji} ${quality.label}` : fallback;
}

export function newEntryId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Rows saved before v2 only have a date plus wall-clock times. Rebuild the
// real start/wake instants from those, following the same rule that was
// used to pick the date when they were saved.
export function deriveTimes(entry) {
  const day = parseDateKey(entry.date);
  if (!day || !/\d:\d\d/.test(entry.sleepStart) || !/\d:\d\d/.test(entry.wakeTime)) {
    return { start: null, wake: null };
  }

  let start = withClockTime(day, entry.sleepStart);
  if (entry.entryType !== "nap" && start.getHours() < 12) start = addDays(start, 1);

  let wake = withClockTime(start, entry.wakeTime);
  if (wake <= start) wake = addDays(wake, 1);

  return { start, wake };
}

export function normalizeEntry(raw) {
  if (!raw) return null;
  const durationMinutes = Number(raw.durationMinutes);
  if (!Number.isFinite(durationMinutes)) return null;

  const entry = {
    entryId: String(raw.entryId || ""),
    entryType: String(raw.entryType || "sleep").toLowerCase() === "nap" ? "nap" : "sleep",
    date: String(raw.date || ""),
    sleepStart: String(raw.sleepStart || ""),
    wakeTime: String(raw.wakeTime || ""),
    durationMinutes,
    quality: String(raw.quality || "").toLowerCase(),
    notes: String(raw.notes || ""),
    reflectionPrompt: String(raw.reflectionPrompt || ""),
    reflection: String(raw.reflection || ""),
    createdAt: String(raw.createdAt || ""),
    startAt: String(raw.startAt || ""),
    wakeAt: String(raw.wakeAt || "")
  };

  const derived = deriveTimes(entry);
  entry.start = parseTimestamp(entry.startAt) || derived.start;
  entry.wake = parseTimestamp(entry.wakeAt) || derived.wake;
  Object.assign(entry, parseNotes(entry.notes));
  entry.durationText = formatDuration(durationMinutes);
  entry.sortTime = (entry.wake || parseTimestamp(entry.createdAt) || parseDateKey(entry.date) || new Date(0)).getTime();
  return entry;
}

export function buildNotes(tags, note, mood = "") {
  const parts = [];
  if (mood) parts.push(`mood: ${mood}`);
  if (tags.length) parts.push(`tags: ${tags.join(", ")}`);
  if (note) parts.push(note);
  return parts.join(" | ");
}

// Inverse of buildNotes. Anything that isn't a mood/tags part is the note.
export function parseNotes(notes) {
  const result = { mood: "", tags: [], note: "" };
  const rest = [];
  String(notes || "").split(" | ").forEach((part) => {
    const text = part.trim();
    if (!text) return;
    if (/^mood:\s*/i.test(text)) result.mood = text.replace(/^mood:\s*/i, "").toLowerCase();
    else if (/^tags:\s*/i.test(text)) result.tags = text.replace(/^tags:\s*/i, "").split(",").map((tag) => tag.trim()).filter(Boolean);
    else rest.push(text);
  });
  result.note = rest.join(" | ");
  return result;
}

// The fields every add/update sends. Auth is added by the API layer, so
// payloads can sit in the offline queue without credentials.
export function buildEntryPayload({ entryId, entryType, start, wake, quality = "", notes = "", reflectionPrompt = "", reflection = "" }) {
  const durationMinutes = minutesBetween(start, wake);
  const isNap = entryType === "nap";

  return {
    entryId: entryId || newEntryId(),
    entryType: isNap ? "nap" : "sleep",
    date: isNap ? dateKey(start) : sleepLogDate(start),
    sleepStart: clockTime(start),
    wakeTime: clockTime(wake),
    startAt: toLocalIso(start),
    wakeAt: toLocalIso(wake),
    durationMinutes,
    durationText: formatDuration(durationMinutes),
    quality,
    notes,
    reflectionPrompt: isNap ? "" : reflectionPrompt,
    reflection: isNap ? "" : reflection,
    createdAt: wake.toISOString()
  };
}
