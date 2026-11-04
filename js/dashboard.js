import { renderCalendar, renderDayDetail } from "./calendar.js";
import { subscribeEntries } from "./entries-store.js";
import { QUALITIES } from "./lib/entries.js";
import { insight, napSummary, sleepDebt, splitEntries, streaks, weekSummary, weeklyRecap } from "./lib/stats.js";
import { formatCompact, formatDuration, formatShort, formatShortDate, formatWeekday, parseDateKey } from "./lib/time.js";
import { getGoalMinutes, subscribePrefs } from "./prefs.js";
import { renderChronotype, renderMonthly, renderRecap } from "./cards.js";
import { chronotype, monthlyReport } from "./lib/insights.js";
import { $, $$, escapeHtml, show } from "./ui.js";

const els = {
  refresh: $("#refreshButton"),
  error: $("#dashboardError"),
  tiles: $("#summaryTiles"),
  nightsMeta: $("#nightsMeta"),
  bars: $("#nightBars"),
  trends: $("#trendList"),
  insight: $("#insightText"),
  calendar: $("#calendar"),
  calendarRange: $("#calendarRange"),
  dayDetail: $("#dayDetail"),
  recap: $("#trendsRecapCard"),
  month: $("#trendsMonthCard"),
  chronotype: $("#chronotypeCard")
};

let lastState = null;

export function initDashboard({ onRefresh }) {
  els.refresh.addEventListener("click", onRefresh);

  els.calendar.addEventListener("click", (event) => {
    const day = event.target.closest("[data-date]");
    if (!day) return;
    $$(".day.is-selected", els.calendar).forEach((cell) => cell.classList.remove("is-selected"));
    day.classList.add("is-selected");
    renderDayDetail(els.dayDetail, day.dataset.date);
  });

  subscribeEntries(renderDashboard);
  subscribePrefs(() => {
    if (lastState) renderDashboard(lastState);
  });
}

function renderDashboard(state) {
  lastState = state;
  const loading = state.status === "loading";
  els.refresh.classList.toggle("is-spinning", loading);
  els.refresh.disabled = loading;

  if (state.status === "error") {
    els.error.textContent = state.hasData
      ? `Showing saved data. Couldn't refresh: ${state.error.message}`
      : `Couldn't load your sleep log: ${state.error.message}`;
    show(els.error);
  } else {
    show(els.error, false);
  }

  if (!state.hasData && !state.entries.length) {
    if (state.status === "error") renderEmpty();
    else renderSkeleton();
    return;
  }

  const goalMinutes = getGoalMinutes();
  const { sleeps, naps } = splitEntries(state.entries);
  const summary = weekSummary(sleeps, goalMinutes);

  renderTiles(summary, state.entries, sleeps, naps, goalMinutes);
  renderBars(summary, goalMinutes);
  renderTrends(summary, goalMinutes);
  renderCalendar(els.calendar, els.calendarRange, state.entries, goalMinutes);

  const recap = weeklyRecap(sleeps, goalMinutes);
  if (recap) renderRecap(els.recap, recap, goalMinutes);
  show(els.recap, Boolean(recap));

  const report = monthlyReport(state.entries, goalMinutes);
  if (report) renderMonthly(els.month, report, goalMinutes);
  show(els.month, Boolean(report));

  renderChronotype(els.chronotype, chronotype(sleeps));
}

function renderSkeleton() {
  els.tiles.innerHTML = Array.from({ length: 4 }, () => `
    <article class="tile"><div class="skeleton skeleton-line short"></div><div class="skeleton skeleton-line big"></div></article>
  `).join("");
  els.bars.innerHTML = Array.from({ length: 4 }, () => '<div class="skeleton skeleton-bar"></div>').join("");
  els.trends.innerHTML = "";
  els.insight.textContent = "";
}

function renderEmpty() {
  els.tiles.innerHTML = "";
  els.bars.innerHTML = '<p class="muted small">Nothing to show yet.</p>';
  els.trends.innerHTML = "";
  els.insight.textContent = "";
}

function tile(label, value, meta, tone = "") {
  return `
    <article class="tile${tone ? ` tile-${tone}` : ""}">
      <span class="tile-label">${label}</span>
      <strong class="tile-value">${value}</strong>
      <small class="tile-meta">${meta}</small>
    </article>
  `;
}

function renderTiles(summary, entries, sleeps, naps, goalMinutes) {
  const streak = streaks(sleeps);
  const napStats = napSummary(naps);
  const debt = sleepDebt(entries, goalMinutes);

  if (!summary) {
    els.tiles.innerHTML = tile("Average", "--", "No nights yet");
    return;
  }

  els.tiles.innerHTML = [
    tile("Average", formatDuration(summary.averageMinutes), `${summary.goalHits}/${summary.count} hit your ${formatCompact(goalMinutes)} goal`),
    tile("Sleep debt", debt.minutes ? formatShort(debt.minutes) : "None", "Weighted, last 14 nights", debt.level === "low" || !debt.minutes ? "good" : "warn"),
    tile("Regularity", summary.regularity, `Bedtime varies ${formatCompact(summary.bedtimeSpread)}`, summary.regularity === "Stable" ? "good" : ""),
    tile("Streak", `${streak.sleep} ${streak.sleep === 1 ? "day" : "days"}`, `${streak.loggedThisWeek}/7 logged · ${streak.reflectedThisWeek}/7 reflections`),
    tile("Naps", napStats.weekMinutes ? formatCompact(napStats.weekMinutes) : "--", napStats.weekCount ? `${napStats.weekCount} this week${napStats.todayMinutes ? ` · ${formatCompact(napStats.todayMinutes)} today` : ""}` : "None this week")
  ].join("");
}

function renderBars(summary, goalMinutes) {
  if (!summary) {
    els.bars.innerHTML = '<p class="muted small">Log a night to see it here.</p>';
    els.nightsMeta.textContent = "";
    return;
  }

  // Scale so the goal sits at ~80% of the track and long nights still fit.
  const scale = Math.max(goalMinutes / 0.8, ...summary.nights.map((entry) => entry.durationMinutes));
  const goalPosition = (goalMinutes / scale) * 100;

  els.nightsMeta.textContent = `Typically ${summary.typicalBedtime} → ${summary.typicalWake}`;
  els.bars.style.setProperty("--goal-position", `${goalPosition}%`);
  els.bars.innerHTML = summary.nights.map((entry) => {
    const date = parseDateKey(entry.date);
    const width = Math.max(6, (entry.durationMinutes / scale) * 100);
    const label = date ? `${formatWeekday(date)} ${formatShortDate(date)}` : entry.date;
    return `
      <button class="bar-row" type="button" data-entry-id="${escapeHtml(entry.entryId)}" aria-label="Edit ${escapeHtml(label)}, ${entry.durationText}">
        <span class="bar-label">${escapeHtml(label)}</span>
        <span class="bar-track"><span class="bar-fill${entry.durationMinutes >= goalMinutes ? " is-goal" : ""}" style="width:${width}%"></span></span>
        <span class="bar-value">${QUALITIES[entry.quality]?.emoji || ""} ${entry.durationText}</span>
      </button>
    `;
  }).join("");
}

function trendText(delta, { time = false } = {}) {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) return "";
  const rounded = Math.round(delta);
  if (Math.abs(rounded) < 5) return '<span class="trend">→ same</span>';
  const arrow = rounded > 0 ? "↑" : "↓";
  const suffix = time ? (rounded > 0 ? " later" : " earlier") : "";
  return `<span class="trend">${arrow} ${formatCompact(rounded)}${suffix}</span>`;
}

function renderTrends(summary, goalMinutes) {
  els.insight.textContent = insight(summary, goalMinutes);

  if (!summary) {
    els.trends.innerHTML = "";
    return;
  }

  const trends = summary.trends;
  const rows = [
    ["Sleep", formatDuration(summary.averageMinutes), trends ? trendText(trends.duration) : ""],
    ["Bedtime", summary.typicalBedtime, trends ? trendText(trends.bedtime, { time: true }) : ""],
    ["Wake", summary.typicalWake, trends ? trendText(trends.wake, { time: true }) : ""]
  ];

  els.trends.innerHTML = rows.map(([label, value, trend]) => `
    <div class="trend-row">
      <dt>${label}</dt>
      <dd><strong>${value}</strong>${trend || (trends ? "" : '<span class="trend muted">needs 2 weeks</span>')}</dd>
    </div>
  `).join("");
}
