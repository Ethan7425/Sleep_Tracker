import { MOODS, QUALITY_RANK } from "./entries.js";
import { countWords } from "./routines.js";
import { average } from "./stats.js";
import { MINUTES_PER_DAY, addDays, bedtimeToMinutes, dateKey, minutesToClock, parseDateKey, startOfDay } from "./time.js";

// Longer-range insights: mood vs sleep, chronotype, the monthly report
// and "on this day" journal memories. Pure functions, unit-tested.

function averageQuality(entries) {
  return average(entries.map((entry) => QUALITY_RANK[entry.quality]).filter(Boolean));
}

// ---------- Mood & sleep ----------

// For each mood picked at bedtime (needs 2+ nights), how that night went
// compared with your overall average.
export function moodSummary(sleeps, { minNights = 2 } = {}) {
  const withMood = sleeps.filter((entry) => entry.mood);
  if (!withMood.length) return null;

  const overall = average(sleeps.map((entry) => entry.durationMinutes));
  const rows = MOODS
    .map((mood) => {
      const nights = withMood.filter((entry) => entry.mood === mood.value);
      if (nights.length < minNights) return null;
      const averageMinutes = Math.round(average(nights.map((entry) => entry.durationMinutes)));
      return {
        ...mood,
        nights: nights.length,
        averageMinutes,
        deltaMinutes: Math.round(averageMinutes - overall),
        quality: averageQuality(nights)
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.nights - a.nights);

  return { tracked: withMood.length, rows };
}

// ---------- Chronotype ----------

// Mid-sleep on free days, corrected for catch-up sleep (the method used by
// the Munich ChronoType Questionnaire). Friday and Saturday nights count
// as free nights. Needs a few of each over the last 8 weeks.
export function chronotype(sleeps, now = new Date(), { weeks = 8, minFree = 3, minWork = 4 } = {}) {
  const since = dateKey(addDays(startOfDay(now), -weeks * 7));
  const recent = sleeps.filter((entry) => entry.date >= since && bedtimeToMinutes(entry.sleepStart) !== null);
  const isFree = (entry) => [5, 6].includes(parseDateKey(entry.date)?.getDay());
  const free = recent.filter(isFree);
  const work = recent.filter((entry) => !isFree(entry));

  if (free.length < minFree || work.length < minWork) {
    return { ready: false, freeNights: free.length, workNights: work.length, minFree, minWork };
  }

  const midSleep = (entry) => bedtimeToMinutes(entry.sleepStart) + entry.durationMinutes / 2;
  const msf = average(free.map(midSleep));
  const msw = average(work.map(midSleep));
  const freeDuration = average(free.map((entry) => entry.durationMinutes));
  const workDuration = average(work.map((entry) => entry.durationMinutes));
  const weekAverage = (5 * workDuration + 2 * freeDuration) / 7;
  const corrected = freeDuration > workDuration ? msf - (freeDuration - weekAverage) / 2 : msf;
  const afterMidnight = corrected - MINUTES_PER_DAY;

  const type =
    afterMidnight < 210 ? "early"
      : afterMidnight < 300 ? "intermediate"
        : afterMidnight < 390 ? "late"
          : "very-late";

  return {
    ready: true,
    type,
    label: {
      early: "Asagata 朝型 · morning type",
      intermediate: "Chūkan 中間 · in-between",
      late: "Yorugata 夜型 · night type",
      "very-late": "Strong night type 夜型"
    }[type],
    midSleep: minutesToClock(corrected),
    naturalBedtime: minutesToClock(corrected - weekAverage / 2),
    naturalWake: minutesToClock(corrected + weekAverage / 2),
    socialJetlagMinutes: Math.round(Math.abs(msf - msw)),
    freeNights: free.length,
    workNights: work.length
  };
}

// ---------- Monthly report ----------

function mondayKey(date) {
  const day = startOfDay(date);
  return dateKey(addDays(day, -((day.getDay() + 6) % 7)));
}

// Report for the previous calendar month.
export function monthlyReport(entries, goalMinutes, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 0);
  const from = dateKey(start);
  const to = dateKey(end);
  const inMonth = entries.filter((entry) => entry.date >= from && entry.date <= to);
  const sleeps = inMonth.filter((entry) => entry.entryType !== "nap");
  if (!sleeps.length) return null;

  const weeks = new Map();
  sleeps.forEach((entry) => {
    const key = mondayKey(parseDateKey(entry.date));
    if (!weeks.has(key)) weeks.set(key, []);
    weeks.get(key).push(entry);
  });
  const bestWeek = [...weeks.entries()]
    .filter(([, nights]) => nights.length >= 3)
    .map(([key, nights]) => ({ start: parseDateKey(key), averageMinutes: Math.round(average(nights.map((entry) => entry.durationMinutes))) }))
    .sort((a, b) => b.averageMinutes - a.averageMinutes)[0] || null;

  const counts = (values) => [...values.reduce((map, value) => map.set(value, (map.get(value) || 0) + 1), new Map())]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);

  const reflections = sleeps.filter((entry) => entry.reflection);
  const highlight = [...reflections].sort((a, b) => countWords(b.reflection) - countWords(a.reflection))[0] || null;
  const nights = new Set(sleeps.map((entry) => entry.date)).size;

  return {
    monthKey: from.slice(0, 7),
    start,
    end,
    nights,
    daysInMonth: end.getDate(),
    averageMinutes: Math.round(average(sleeps.map((entry) => entry.durationMinutes))),
    goalHits: sleeps.filter((entry) => entry.durationMinutes >= goalMinutes).length,
    entries: sleeps.length,
    naps: inMonth.length - sleeps.length,
    bestWeek,
    topTags: counts(sleeps.flatMap((entry) => entry.tags)).slice(0, 3),
    topMood: counts(sleeps.map((entry) => entry.mood).filter(Boolean))[0] || null,
    journalEntries: reflections.length,
    journalWords: reflections.reduce((sum, entry) => sum + countWords(entry.reflection), 0),
    highlight
  };
}

// ---------- On this day ----------

const MEMORY_SPANS = [
  { label: "A week ago", shift: (date) => addDays(date, -7), slack: 0 },
  { label: "A month ago", shift: (date) => new Date(date.getFullYear(), date.getMonth() - 1, date.getDate()), slack: 2 },
  { label: "A year ago", shift: (date) => new Date(date.getFullYear() - 1, date.getMonth(), date.getDate()), slack: 3 }
];

// Journal entries from about a week, a month and a year back. "Yesterday's
// night" is the reference, since tonight's entry doesn't exist yet. For
// the longer spans the nearest entry within a few days counts.
export function onThisDay(reflections, now = new Date()) {
  const byDate = new Map(reflections.map((entry) => [entry.date, entry]));
  const reference = addDays(startOfDay(now), -1);
  const used = new Set();

  return MEMORY_SPANS
    .map((span) => {
      const target = span.shift(reference);
      for (let distance = 0; distance <= span.slack; distance += 1) {
        for (const offset of distance ? [-distance, distance] : [0]) {
          const entry = byDate.get(dateKey(addDays(target, offset)));
          if (entry && !used.has(entry)) {
            used.add(entry);
            return { label: span.label, entry };
          }
        }
      }
      return null;
    })
    .filter(Boolean);
}
