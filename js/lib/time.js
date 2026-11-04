// Pure date/time helpers. Nothing here touches the DOM or storage, so it
// can be unit-tested in Node (see tests/).

export const MINUTES_PER_DAY = 24 * 60;

export function pad(value) {
  return String(value).padStart(2, "0");
}

export function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDateKey(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60000);
}

export function minutesBetween(start, end) {
  return Math.max(0, Math.round((end - start) / 60000));
}

export function clockTime(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function clockToMinutes(value) {
  const match = String(value || "").match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

// Bedtimes straddle midnight, so 00:30 should average with 23:30 as
// "an hour apart", not "23 hours apart". Times before noon count as the
// following day.
export function bedtimeToMinutes(value) {
  const minutes = clockToMinutes(value);
  if (minutes === null) return null;
  return minutes < 12 * 60 ? minutes + MINUTES_PER_DAY : minutes;
}

export function minutesToClock(totalMinutes) {
  const rounded = ((Math.round(totalMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${pad(Math.floor(rounded / 60))}:${pad(rounded % 60)}`;
}

export function withClockTime(date, hhmm) {
  const minutes = clockToMinutes(hhmm) ?? 0;
  const copy = new Date(date);
  copy.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return copy;
}

// The next moment the wall clock reads `hhmm`, strictly after `now`.
export function nextOccurrence(now, hhmm) {
  const next = withClockTime(now, hhmm);
  return next <= now ? addDays(next, 1) : next;
}

// A sleep that starts before noon belongs to the previous night.
export function sleepLogDate(start) {
  const day = startOfDay(start);
  return dateKey(start.getHours() < 12 ? addDays(day, -1) : day);
}

export function formatDuration(totalMinutes) {
  const minutes = Math.max(0, Math.round(totalMinutes));
  return `${Math.floor(minutes / 60)}h ${pad(minutes % 60)}m`;
}

// "22m" under an hour, "1h 05m" above it.
export function formatShort(totalMinutes) {
  const minutes = Math.max(0, Math.round(totalMinutes));
  return minutes < 60 ? `${minutes}m` : formatDuration(minutes);
}

export function formatCompact(totalMinutes) {
  const minutes = Math.abs(Math.round(totalMinutes));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}m`;
  if (!rest) return `${hours}h`;
  return `${hours}h ${rest}m`;
}

export function formatSigned(totalMinutes) {
  const rounded = Math.round(totalMinutes);
  return `${rounded >= 0 ? "+" : "−"}${formatCompact(rounded)}`;
}

// ISO 8601 in local time with the UTC offset, e.g. 2026-11-03T23:41:00+01:00.
// Keeps both the exact instant and the wall-clock time it was recorded at,
// so travel and DST changes don't corrupt durations.
export function toLocalIso(date) {
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const abs = Math.abs(offset);
  return `${dateKey(date)}T${clockTime(date)}:${pad(date.getSeconds())}${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

export function parseTimestamp(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toDateTimeLocalValue(date) {
  return `${dateKey(date)}T${clockTime(date)}`;
}

export function parseDateTimeLocal(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  return new Date(y, mo - 1, d, h, mi);
}

export function formatWeekday(date) {
  return new Intl.DateTimeFormat([], { weekday: "short" }).format(date);
}

export function formatShortDate(date) {
  return new Intl.DateTimeFormat([], { month: "short", day: "numeric" }).format(date);
}

export function formatLongDate(date) {
  return new Intl.DateTimeFormat([], { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(date);
}

export function formatMonth(date) {
  return new Intl.DateTimeFormat([], { month: "long", year: "numeric" }).format(date);
}

export function greetingFor(date) {
  const hour = date.getHours();
  if (hour < 5) return "Late night";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
