import { NIGHT_END_HOUR } from "./config.js";
import { getEntriesState } from "./entries-store.js";
import { qualityText } from "./lib/entries.js";
import { renderMonthly, renderRecap } from "./cards.js";
import { monthlyReport } from "./lib/insights.js";
import { cycleWakeTimes, isLastNightMissing, morningScore, napSummary, sleepDebt, splitEntries, weeklyRecap } from "./lib/stats.js";
import {
  addDays,
  addMinutes,
  clockTime,
  dateKey,
  formatCompact,
  formatDuration,
  formatShort,
  formatShortDate,
  formatSigned,
  nextOccurrence,
  parseDateKey,
  startOfDay
} from "./lib/time.js";
import { getGoalMinutes, getWakeTime } from "./prefs.js";
import { KEYS, readString, writeString } from "./storage.js";
import { $, escapeHtml, show } from "./ui.js";

// The cards on the Today tab around the main action: last night (with
// its score), the forecast for tonight, sleep debt, and the Monday recap.

const els = {
  error: $("#todayError"),
  lastNight: $("#lastNightCard"),
  forecast: $("#forecast"),
  debt: $("#debtCard"),
  recap: $("#todayRecapCard"),
  month: $("#todayMonthCard")
};

const DEBT_METER_MAX = 5 * 60;
let scoreOpen = false;

export function initToday({ onLogLastNight }) {
  els.lastNight.addEventListener("click", (event) => {
    if (event.target.closest("[data-log-last-night]")) onLogLastNight();
    if (event.target.closest("[data-toggle-score]")) {
      scoreOpen = !scoreOpen;
      renderToday();
    }
  });
  els.recap.addEventListener("click", (event) => {
    if (!event.target.closest("[data-dismiss]")) return;
    writeString(KEYS.recapDismissed, els.recap.dataset.key || "");
    show(els.recap, false);
  });
  els.month.addEventListener("click", (event) => {
    if (!event.target.closest("[data-dismiss]")) return;
    writeString(KEYS.monthDismissed, els.month.dataset.key || "");
    show(els.month, false);
  });
}

export function renderToday(now = new Date(), { night = true } = {}) {
  const state = getEntriesState();
  const goalMinutes = getGoalMinutes();
  const { sleeps, naps } = splitEntries(state.entries);
  const debt = sleepDebt(state.entries, goalMinutes, now);

  // A stale cache is fine to show quietly, but an outdated backend or an
  // empty screen needs explaining here, not only on the Trends tab.
  const error = state.status === "error" && (state.error.kind === "outdated" || !state.hasData) ? state.error : null;
  els.error.textContent = error ? `Couldn't load your sleep log: ${error.message}` : "";
  show(els.error, Boolean(error));

  renderLastNight(now, state, sleeps, naps, goalMinutes);
  renderForecast(now, night, debt, goalMinutes);
  renderDebt(debt, now, goalMinutes, state);

  // The recap shows on Mondays and Tuesdays until dismissed; it's always
  // available on the Trends tab.
  const recap = weeklyRecap(sleeps, goalMinutes, now);
  const earlyWeek = [1, 2].includes(now.getDay());
  const visible = Boolean(recap && earlyWeek && readString(KEYS.recapDismissed) !== recap.weekKey);
  if (visible) renderRecap(els.recap, recap, goalMinutes, { dismissible: true });
  show(els.recap, visible);

  // Same idea for the monthly report, on the 1st–3rd of the month.
  const report = monthlyReport(state.entries, goalMinutes, now);
  const showMonth = Boolean(report && now.getDate() <= 3 && readString(KEYS.monthDismissed) !== report.monthKey);
  if (showMonth) renderMonthly(els.month, report, goalMinutes, { dismissible: true });
  show(els.month, showMonth);
}

// Bedtime for tonight: a full goal before the usual wake time, plus a
// little extra when there's sleep debt to pay back.
export function tonightPlan(now, debt, goalMinutes) {
  const wakeTime = getWakeTime();
  const wake = nextOccurrence(now, wakeTime);
  const bedtime = addMinutes(wake, -(goalMinutes + debt.recoveryMinutes));
  return { wake, wakeTime, bedtime, recovery: debt.recoveryMinutes };
}

function renderLastNight(now, state, sleeps, naps, goalMinutes) {
  const latest = sleeps[0];

  if (!latest && !state.hasData && state.status !== "error") {
    els.lastNight.innerHTML = `
      <div class="skeleton skeleton-line short"></div>
      <div class="skeleton skeleton-line big"></div>
      <div class="skeleton skeleton-line"></div>
    `;
    return;
  }

  if (!latest) {
    els.lastNight.innerHTML = `
      <span class="eyebrow">Last night</span>
      <strong class="last-night-value">--</strong>
      <span class="muted">${state.status === "error" && !state.hasData ? "Couldn't load your sleep log." : "No nights logged yet."}</span>
    `;
    return;
  }

  const today = startOfDay(now);
  const label = latest.date >= dateKey(addDays(today, -1))
    ? "Last night"
    : formatShortDate(parseDateKey(latest.date) || today);
  const diff = latest.durationMinutes - goalMinutes;
  const napsToday = napSummary(naps, now);
  const morning = now.getHours() >= NIGHT_END_HOUR && now.getHours() < 15;
  const missing = morning && state.hasData && isLastNightMissing(sleeps, now);
  const score = morningScore(latest, sleeps, goalMinutes);

  els.lastNight.innerHTML = `
    <div class="last-night-top">
      <span class="eyebrow">${escapeHtml(label)}</span>
      <span class="badge ${diff >= 0 ? "badge-good" : "badge-warn"}">${formatSigned(diff)} vs goal</span>
    </div>
    <div class="last-night-main">
      <div class="last-night-text">
        <strong class="last-night-value">${latest.durationText}</strong>
        <span class="muted">${escapeHtml(latest.sleepStart)} → ${escapeHtml(latest.wakeTime)}${latest.quality ? ` · ${qualityText(latest.quality)}` : ""}</span>
        ${napsToday.todayMinutes ? `<span class="muted small">+ ${formatCompact(napsToday.todayMinutes)} of naps today</span>` : ""}
      </div>
      ${score ? scoreRing(score) : ""}
    </div>
    ${score && scoreOpen ? scoreBreakdown(score) : ""}
    <div class="last-night-actions">
      ${missing ? '<button class="button-text log-missing" type="button" data-log-last-night>Forgot last night? Log it →</button>' : "<span></span>"}
      <button class="button-text edit-link" type="button" data-entry-id="${escapeHtml(latest.entryId)}">Edit</button>
    </div>
  `;
}

function scoreRing({ score, label }) {
  const circumference = 2 * Math.PI * 26;
  return `
    <button class="score" type="button" data-toggle-score aria-expanded="${scoreOpen}" aria-label="Sleep score ${score}, ${label}. Show breakdown">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle class="score-track" cx="32" cy="32" r="26"/>
        <circle class="score-fill" cx="32" cy="32" r="26" stroke-dasharray="${circumference}" stroke-dashoffset="${circumference * (1 - score / 100)}"/>
      </svg>
      <span class="score-value">${score}</span>
      <span class="score-label">${label}</span>
    </button>
  `;
}

function scoreBreakdown({ parts }) {
  return `
    <div class="score-breakdown">
      ${parts.map((part) => `
        <div class="score-part">
          <span>${part.label}</span>
          <span class="score-bar"><span style="width:${part.points === null ? 0 : (part.points / part.max) * 100}%"></span></span>
          <strong>${part.points === null ? "–" : `${part.points}/${part.max}`}</strong>
          <small>${escapeHtml(part.note)}</small>
        </div>
      `).join("")}
    </div>
  `;
}

function renderForecast(now, night, debt, goalMinutes) {
  const plan = tonightPlan(now, debt, goalMinutes);
  const goalText = formatCompact(goalMinutes);
  const extra = plan.recovery ? ` + ${formatCompact(plan.recovery)} catch-up` : "";

  if (!night) {
    els.forecast.innerHTML = `
      <span>Tonight: bed by <strong>${clockTime(plan.bedtime)}</strong></span>
      <span class="muted small">${goalText}${extra} before your ${plan.wakeTime} wake-up</span>
    `;
    return;
  }

  const late = now > plan.bedtime;
  // Mark the latest cycle end that's still no more than ~10m past your usual wake time.
  const cycles = cycleWakeTimes(now);
  const bestIndex = cycles.reduce((best, item, index) => (item.time <= addMinutes(plan.wake, 10) ? index : best), -1);

  els.forecast.innerHTML = `
    <span>Sleep now → <strong>${formatDuration(Math.max(0, Math.round((plan.wake - now) / 60000)))}</strong> before ${plan.wakeTime}</span>
    <span class="muted small">${late ? `Past tonight's bedtime (${clockTime(plan.bedtime)})` : `Bed by ${clockTime(plan.bedtime)} for ${goalText}${extra}`}</span>
    <span class="cycle-row" aria-label="Wake times at the end of a sleep cycle">
      <span class="muted small">Wake on a cycle</span>
      ${cycles.map((item, index) => `<span class="cycle${index === bestIndex ? " is-best" : ""}" title="${item.cycles} cycles">${clockTime(item.time)}</span>`).join("")}
    </span>
  `;
}

function renderDebt(debt, now, goalMinutes, state) {
  if (!state.hasData && !state.entries.length) {
    els.debt.innerHTML = '<div class="skeleton skeleton-line short"></div><div class="skeleton skeleton-line big"></div>';
    return;
  }

  const plan = tonightPlan(now, debt, goalMinutes);
  const levelText = { none: "No data", low: "Low", moderate: "Moderate", high: "High" }[debt.level];
  const message = debt.level === "none"
    ? "Log a few nights to see your sleep debt."
    : debt.minutes === 0
      ? "All caught up. Keep your usual bedtime."
      : `Going to bed ${formatCompact(debt.recoveryMinutes)} earlier pays it back over a few nights. Tonight: bed by <strong>${clockTime(plan.bedtime)}</strong>.`;

  els.debt.innerHTML = `
    <div class="insight-head">
      <span class="eyebrow">Sleep debt</span>
      <span class="badge badge-${debt.level}">${levelText}</span>
    </div>
    <strong class="insight-value">${debt.level === "none" ? "--" : formatShort(debt.minutes)}</strong>
    <div class="meter" aria-hidden="true"><span style="width:${Math.min(100, (debt.minutes / DEBT_METER_MAX) * 100)}%"></span></div>
    <p class="small">${message}</p>
    <p class="muted small">Weighted over the last 14 nights (${debt.nights} logged). Recent nights count more.</p>
  `;
}
