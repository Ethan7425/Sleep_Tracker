import {
  addDays,
  addMinutes,
  bedtimeToMinutes,
  clockToMinutes,
  dateKey,
  formatDuration,
  minutesToClock,
  startOfDay
} from "./time.js";

const byNewest = (a, b) => b.sortTime - a.sortTime;

export function splitEntries(entries) {
  return {
    sleeps: entries.filter((entry) => entry.entryType !== "nap").sort(byNewest),
    naps: entries.filter((entry) => entry.entryType === "nap").sort(byNewest)
  };
}

export function average(values) {
  const valid = values.filter((value) => Number.isFinite(value));
  if (!valid.length) return null;
  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

export function spread(values) {
  const valid = values.filter((value) => Number.isFinite(value));
  if (!valid.length) return 0;
  return Math.max(...valid) - Math.min(...valid);
}

export function totalMinutes(entries) {
  return entries.reduce((sum, entry) => sum + entry.durationMinutes, 0);
}

export function regularityLabel(spreadMinutes) {
  if (spreadMinutes <= 45) return "Stable";
  if (spreadMinutes <= 90) return "Variable";
  return "Irregular";
}

// Stats over the 7 most recent logged nights, compared with the 7 before.
export function weekSummary(sleeps, goalMinutes) {
  const recent = sleeps.slice(0, 7);
  const previous = sleeps.slice(7, 14);

  if (!recent.length) return null;

  const bedtimes = recent.map((entry) => bedtimeToMinutes(entry.sleepStart));
  const wakes = recent.map((entry) => clockToMinutes(entry.wakeTime));
  const bedtimeSpread = spread(bedtimes);
  const wakeSpread = spread(wakes);

  const summary = {
    nights: recent,
    count: recent.length,
    averageMinutes: Math.round(average(recent.map((entry) => entry.durationMinutes))),
    debtMinutes: recent.reduce((sum, entry) => sum + (entry.durationMinutes - goalMinutes), 0),
    goalHits: recent.filter((entry) => entry.durationMinutes >= goalMinutes).length,
    typicalBedtime: minutesToClock(average(bedtimes) ?? 0),
    typicalWake: minutesToClock(average(wakes) ?? 0),
    bedtimeSpread,
    wakeSpread,
    regularity: regularityLabel(Math.max(bedtimeSpread, wakeSpread)),
    trends: null
  };

  if (previous.length) {
    summary.trends = {
      duration: summary.averageMinutes - average(previous.map((entry) => entry.durationMinutes)),
      bedtime: average(bedtimes) - average(previous.map((entry) => bedtimeToMinutes(entry.sleepStart))),
      wake: average(wakes) - average(previous.map((entry) => clockToMinutes(entry.wakeTime)))
    };
  }

  return summary;
}

// Consecutive days ending today (or yesterday, if today isn't logged yet).
export function countStreak(dateKeys, today = new Date()) {
  let cursor = startOfDay(today);
  if (!dateKeys.has(dateKey(cursor))) cursor = addDays(cursor, -1);

  let streak = 0;
  while (dateKeys.has(dateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function countInLastDays(dateKeys, days, today = new Date()) {
  let count = 0;
  for (let offset = 0; offset < days; offset += 1) {
    if (dateKeys.has(dateKey(addDays(startOfDay(today), -offset)))) count += 1;
  }
  return count;
}

export function streaks(sleeps, today = new Date()) {
  const logged = new Set(sleeps.map((entry) => entry.date));
  const reflected = new Set(sleeps.filter((entry) => entry.reflection).map((entry) => entry.date));

  return {
    sleep: countStreak(logged, today),
    loggedThisWeek: countInLastDays(logged, 7, today),
    reflection: countStreak(reflected, today),
    reflectedThisWeek: countInLastDays(reflected, 7, today)
  };
}

export function napSummary(naps, today = new Date()) {
  const todayKey = dateKey(today);
  const weekStart = dateKey(addDays(startOfDay(today), -6));
  const todayNaps = naps.filter((nap) => nap.date === todayKey);
  const weekNaps = naps.filter((nap) => nap.date >= weekStart && nap.date <= todayKey);

  return {
    today: todayNaps,
    todayMinutes: totalMinutes(todayNaps),
    weekCount: weekNaps.length,
    weekMinutes: totalMinutes(weekNaps)
  };
}

export function groupByDate(entries) {
  const grouped = new Map();
  entries.forEach((entry) => {
    if (!grouped.has(entry.date)) grouped.set(entry.date, []);
    grouped.get(entry.date).push(entry);
  });
  return grouped;
}

export function heatmapLevel(minutes, goalMinutes) {
  if (!minutes) return 0;
  if (minutes < 300) return 1;
  if (minutes < 420) return 2;
  if (minutes < goalMinutes) return 3;
  return 4;
}

// The bedtime that gives a full goal's worth of sleep before the wake time.
export function bedtimeFor(wakeTime, goalMinutes) {
  return minutesToClock((clockToMinutes(wakeTime) ?? 0) - goalMinutes);
}

// True when the most recent sleep isn't from last night, i.e. there's
// probably a night the user forgot to track.
export function isLastNightMissing(sleeps, now = new Date()) {
  const lastNightKey = dateKey(addDays(startOfDay(now), -1));
  return !sleeps.some((entry) => entry.date >= lastNightKey);
}

export function insight(summary, goalMinutes) {
  if (!summary) return "Log a night to start seeing patterns.";

  const goalText = formatDuration(goalMinutes);

  if (summary.debtMinutes <= -120) {
    return `You're ${formatDuration(-summary.debtMinutes)} short of your ${goalText} goal over the last ${summary.count} nights. An earlier night or two would help.`;
  }
  if (summary.regularity === "Irregular") {
    return `Your bedtime varies by ${formatDuration(summary.bedtimeSpread)}. A steadier bedtime usually helps more than extra hours.`;
  }
  if (summary.goalHits === summary.count) {
    return `Every recent night hit your ${goalText} goal. Keep it going.`;
  }
  return `You averaged ${formatDuration(summary.averageMinutes)} over the last ${summary.count} nights.`;
}

// ---------- Sleep debt ----------

export const DEBT_WINDOW_DAYS = 14;
export const MAX_RECOVERY_MINUTES = 60;

// Weighted shortfall over the last 14 nights: last night counts fully and
// each older night a little less. Unlogged nights are skipped rather than
// counted as zero, and naps on a date count towards that date.
export function sleepDebt(entries, goalMinutes, now = new Date()) {
  const byDate = new Map();
  entries.forEach((entry) => {
    const day = byDate.get(entry.date) || { sleep: 0, nap: 0 };
    if (entry.entryType === "nap") day.nap += entry.durationMinutes;
    else day.sleep = Math.max(day.sleep, entry.durationMinutes);
    byDate.set(entry.date, day);
  });

  const today = startOfDay(now);
  let weighted = 0;
  let nights = 0;

  for (let age = 1; age <= DEBT_WINDOW_DAYS; age += 1) {
    const day = byDate.get(dateKey(addDays(today, -age)));
    if (!day?.sleep) continue;
    const weight = (DEBT_WINDOW_DAYS + 1 - age) / DEBT_WINDOW_DAYS;
    weighted += weight * (goalMinutes - day.sleep - day.nap);
    nights += 1;
  }

  const minutes = Math.max(0, Math.round(weighted));
  return {
    minutes,
    nights,
    level: !nights ? "none" : minutes < 60 ? "low" : minutes < 180 ? "moderate" : "high",
    // Pay back a third of the debt per night, at most an hour, in 5m steps.
    recoveryMinutes: Math.min(MAX_RECOVERY_MINUTES, Math.round(minutes / 3 / 5) * 5)
  };
}

// ---------- Morning score ----------

const QUALITY_POINTS = { bad: 6, meh: 13, good: 20, amazing: 25 };

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

// 0–100 for one night: duration vs goal (50), bedtime consistency vs your
// usual (25) and your own rating (25). Unrated nights are scaled up from
// the other two so they aren't punished for a missing tap.
export function morningScore(entry, sleeps, goalMinutes) {
  if (!entry) return null;

  const ratio = entry.durationMinutes / goalMinutes;
  const oversleep = Math.max(0, entry.durationMinutes - goalMinutes - 90);
  const durationPoints = Math.max(0, 50 * Math.min(1, ratio) - Math.min(10, oversleep / 6));

  const index = sleeps.indexOf(entry);
  const history = sleeps.slice(index + 1, index + 8).map((night) => bedtimeToMinutes(night.sleepStart));
  const usual = median(history);
  const bedtime = bedtimeToMinutes(entry.sleepStart);
  const deviation = usual === null || bedtime === null ? null : Math.abs(bedtime - usual);
  const consistencyPoints = deviation === null ? 20 : 25 * Math.max(0, 1 - deviation / 120);

  const qualityPoints = QUALITY_POINTS[entry.quality];
  const raw = qualityPoints === undefined
    ? ((durationPoints + consistencyPoints) / 75) * 100
    : durationPoints + consistencyPoints + qualityPoints;
  const score = Math.round(Math.max(0, Math.min(100, raw)));

  return {
    score,
    label: score >= 85 ? "Great" : score >= 70 ? "Good" : score >= 50 ? "Fair" : "Rough",
    parts: [
      { label: "Duration", points: Math.round(durationPoints), max: 50, note: `${formatDuration(entry.durationMinutes)} of ${formatDuration(goalMinutes)}` },
      {
        label: "Consistency",
        points: Math.round(consistencyPoints),
        max: 25,
        note: deviation === null ? "Not enough history yet" : `Bedtime ${Math.round(deviation)}m from your usual ${minutesToClock(usual)}`
      },
      {
        label: "Feeling",
        points: qualityPoints ?? null,
        max: 25,
        note: qualityPoints === undefined ? "Not rated" : `Rated ${entry.quality}`
      }
    ]
  };
}

// ---------- Weekly recap ----------

function mondayOf(date) {
  const day = startOfDay(date);
  return addDays(day, -((day.getDay() + 6) % 7));
}

function weekStats(sleeps, start) {
  const from = dateKey(start);
  const to = dateKey(addDays(start, 6));
  const nights = sleeps.filter((entry) => entry.date >= from && entry.date <= to);
  if (!nights.length) return null;
  return {
    nights,
    averageMinutes: Math.round(average(nights.map((entry) => entry.durationMinutes))),
    bedtime: average(nights.map((entry) => bedtimeToMinutes(entry.sleepStart)))
  };
}

// Summary of last calendar week (Mon–Sun) compared with the week before.
export function weeklyRecap(sleeps, goalMinutes, now = new Date()) {
  const start = addDays(mondayOf(now), -7);
  const week = weekStats(sleeps, start);
  if (!week) return null;

  const prior = weekStats(sleeps, addDays(start, -7));
  const byDuration = [...week.nights].sort((a, b) => b.durationMinutes - a.durationMinutes);

  return {
    weekKey: dateKey(start),
    start,
    end: addDays(start, 6),
    count: week.nights.length,
    averageMinutes: week.averageMinutes,
    goalHits: week.nights.filter((entry) => entry.durationMinutes >= goalMinutes).length,
    typicalBedtime: minutesToClock(week.bedtime),
    averageShift: prior ? week.averageMinutes - prior.averageMinutes : null,
    bedtimeShift: prior ? Math.round(week.bedtime - prior.bedtime) : null,
    best: byDuration[0],
    worst: byDuration[byDuration.length - 1],
    reflections: week.nights.filter((entry) => entry.reflection).length
  };
}

// ---------- Sleep cycles ----------

export const CYCLE_MINUTES = 90;

// Wake times that land at the end of a ~90-minute cycle if you fall
// asleep after `latency` minutes.
export function cycleWakeTimes(now, { latency = 15, cycles = [4, 5, 6] } = {}) {
  return cycles.map((count) => ({ cycles: count, time: addMinutes(now, latency + count * CYCLE_MINUTES) }));
}
