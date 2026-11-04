import { qualityText } from "./lib/entries.js";
import { groupByDate, heatmapLevel, totalMinutes } from "./lib/stats.js";
import { dateKey, formatDuration, formatLongDate, formatMonth, parseDateKey, startOfDay } from "./lib/time.js";
import { escapeHtml } from "./ui.js";

// Month-by-month calendar, newest month first. Day details are rebuilt
// on tap from the entries map instead of being stuffed into attributes.

let byDate = new Map();

export function renderCalendar(container, rangeLabel, entries, goalMinutes, today = new Date()) {
  byDate = groupByDate(entries);
  const sleepsByDate = groupByDate(entries.filter((entry) => entry.entryType !== "nap"));

  const dates = [...byDate.keys()].map(parseDateKey).filter(Boolean).sort((a, b) => a - b);
  const todayStart = startOfDay(today);
  const first = dates[0] || todayStart;
  const months = [];

  for (
    let cursor = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);
    cursor >= new Date(first.getFullYear(), first.getMonth(), 1);
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1)
  ) {
    months.push(renderMonth(cursor, todayStart, sleepsByDate, goalMinutes));
  }

  container.innerHTML = months.join("");
  rangeLabel.textContent = dates.length
    ? `${new Intl.DateTimeFormat([], { month: "short", year: "numeric" }).format(first)} – now`
    : "";
}

function renderMonth(monthStart, today, sleepsByDate, goalMinutes) {
  const year = monthStart.getFullYear();
  const month = monthStart.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = (monthStart.getDay() + 6) % 7;
  const cells = Array.from({ length: leadingBlanks }, () => '<span class="day-empty"></span>');
  const monthSleeps = [];

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const key = dateKey(date);
    const sleeps = sleepsByDate.get(key) || [];
    const all = byDate.get(key) || [];
    monthSleeps.push(...sleeps);

    // Imported data sometimes has two rows on one date; show the longest
    // rather than adding them into an impossible 15-hour night.
    const minutes = Math.max(0, ...sleeps.map((entry) => entry.durationMinutes));
    const classes = [
      "day",
      `level-${heatmapLevel(minutes, goalMinutes)}`,
      all.some((entry) => entry.entryType === "nap") ? "has-nap" : "",
      date > today ? "is-future" : "",
      key === dateKey(today) ? "is-today" : ""
    ].filter(Boolean).join(" ");
    const label = `${formatLongDate(date)}${minutes ? `, ${formatDuration(minutes)}` : ", no entry"}`;

    cells.push(`<button class="${classes}" type="button" data-date="${key}" aria-label="${escapeHtml(label)}"${date > today ? " disabled" : ""}>${day}</button>`);
  }

  const nights = new Set(monthSleeps.map((entry) => entry.date)).size;
  const summary = nights
    ? `${nights} nights · avg ${formatDuration(Math.round(totalMinutes(monthSleeps) / monthSleeps.length))}`
    : "No data";

  return `
    <article class="month">
      <div class="month-head">
        <h4>${escapeHtml(formatMonth(monthStart))}</h4>
        <span>${summary}</span>
      </div>
      <div class="weekdays" aria-hidden="true"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>
      <div class="days">${cells.join("")}</div>
    </article>
  `;
}

export function renderDayDetail(container, key) {
  const date = parseDateKey(key);
  const entries = [...(byDate.get(key) || [])].sort((a, b) => a.sortTime - b.sortTime);

  if (!entries.length) {
    container.innerHTML = `
      <p class="day-detail-date">${escapeHtml(formatLongDate(date))}</p>
      <p class="muted small">Nothing logged.</p>
    `;
    return;
  }

  const reflection = entries.find((entry) => entry.reflection);
  const notes = entries.map((entry) => entry.notes).filter(Boolean);

  container.innerHTML = `
    <p class="day-detail-date">${escapeHtml(formatLongDate(date))}</p>
    ${entries.map((entry) => `
      <div class="detail-row">
        <span class="detail-type">${entry.entryType === "nap" ? "Nap" : "Sleep"}</span>
        <span>${entry.durationText} · ${escapeHtml(entry.sleepStart)}–${escapeHtml(entry.wakeTime)}${entry.quality ? ` · ${qualityText(entry.quality)}` : ""}</span>
        ${entry.entryId ? `<button class="chip" type="button" data-entry-id="${escapeHtml(entry.entryId)}">Edit</button>` : ""}
      </div>
    `).join("")}
    ${reflection ? `<p class="small"><b>${escapeHtml(reflection.reflectionPrompt || "Reflection")}</b> ${escapeHtml(reflection.reflection)}</p>` : ""}
    ${notes.length ? `<p class="small muted">Notes: ${escapeHtml(notes.join(" | "))}</p>` : ""}
  `;
}
