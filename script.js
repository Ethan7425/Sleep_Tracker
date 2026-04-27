const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwc0-iZCDIYnj0UpBqszuBq09TI02EpYqW1VlDLScCwv95f6IJplRgt22Kfiq14sZj07A/exec";

const SESSION_KEY = "sleepSession";
const GOAL_KEY = "sleepGoalHours";
const DEFAULT_GOAL_HOURS = 8;

const qualities = {
  bad: { label: "Bad", emoji: "😴" },
  meh: { label: "Meh", emoji: "😐" },
  good: { label: "Good", emoji: "🙂" },
  amazing: { label: "Amazing", emoji: "🔥" }
};

const sleepTags = [
  { value: "workout", label: "Workout" },
  { value: "late-screen", label: "Late screen" },
  { value: "stress", label: "Stress" },
  { value: "caffeine", label: "Caffeine" },
  { value: "woke-up", label: "Woke up" },
  { value: "nap", label: "Nap" }
];

const els = {
  stateTitle: document.querySelector("#stateTitle"),
  currentTime: document.querySelector("#currentTime"),
  idleView: document.querySelector("#idleView"),
  activeView: document.querySelector("#activeView"),
  qualityView: document.querySelector("#qualityView"),
  predictionGrid: document.querySelector("#predictionGrid"),
  startSleepButton: document.querySelector("#startSleepButton"),
  endSleepButton: document.querySelector("#endSleepButton"),
  manualStart: document.querySelector("#manualStart"),
  manualWake: document.querySelector("#manualWake"),
  manualReviewButton: document.querySelector("#manualReviewButton"),
  startedAt: document.querySelector("#startedAt"),
  currentDuration: document.querySelector("#currentDuration"),
  endedDuration: document.querySelector("#endedDuration"),
  startCorrection: document.querySelector("#startCorrection"),
  wakeCorrection: document.querySelector("#wakeCorrection"),
  noteInput: document.querySelector("#noteInput"),
  tagGrid: document.querySelector("#tagGrid"),
  qualityGrid: document.querySelector("#qualityGrid"),
  saveStatus: document.querySelector("#saveStatus"),
  confirmationCard: document.querySelector("#confirmationCard"),
  goalInput: document.querySelector("#goalInput"),
  dashboardLoading: document.querySelector("#dashboardLoading"),
  dashboardError: document.querySelector("#dashboardError"),
  dashboardContent: document.querySelector("#dashboardContent"),
  lastDuration: document.querySelector("#lastDuration"),
  lastMeta: document.querySelector("#lastMeta"),
  averageDuration: document.querySelector("#averageDuration"),
  averageMeta: document.querySelector("#averageMeta"),
  goalComparison: document.querySelector("#goalComparison"),
  weekLoggedCount: document.querySelector("#weekLoggedCount"),
  typicalBedtime: document.querySelector("#typicalBedtime"),
  bedtimeRange: document.querySelector("#bedtimeRange"),
  typicalWake: document.querySelector("#typicalWake"),
  wakeRange: document.querySelector("#wakeRange"),
  sleepDebt: document.querySelector("#sleepDebt"),
  goalHitCount: document.querySelector("#goalHitCount"),
  lastSevenList: document.querySelector("#lastSevenList"),
  sleepHeatmap: document.querySelector("#sleepHeatmap"),
  heatmapRange: document.querySelector("#heatmapRange"),
  heatmapDetail: document.querySelector("#heatmapDetail"),
  insightText: document.querySelector("#insightText")
};

let pendingSleep = null;
let activeTimer = null;

function init() {
  renderQualityButtons();
  renderTagButtons();
  bindEvents();
  loadGoal();
  tickClock();
  setInterval(tickClock, 15000);
  renderState();
  fetchDashboard();
}

function bindEvents() {
  els.startSleepButton.addEventListener("click", startSleep);
  els.endSleepButton.addEventListener("click", endSleep);
  els.manualReviewButton.addEventListener("click", reviewManualSleep);
  els.goalInput.addEventListener("change", saveGoal);
  els.sleepHeatmap.addEventListener("click", showHeatmapDetail);
}

function renderQualityButtons() {
  els.qualityGrid.innerHTML = Object.entries(qualities)
    .map(([value, quality]) => `
      <button class="quality-button" type="button" data-quality="${value}">
        <span>${quality.emoji}</span>
        ${quality.label}
      </button>
    `)
    .join("");

  els.qualityGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-quality]");
    if (!button || !pendingSleep) return;
    saveSleepEntry(button.dataset.quality);
  });
}

function renderTagButtons() {
  els.tagGrid.innerHTML = sleepTags
    .map((tag) => `
      <button class="tag-button" type="button" data-tag="${tag.value}" aria-pressed="false">
        ${tag.label}
      </button>
    `)
    .join("");

  els.tagGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tag]");
    if (!button) return;

    const isSelected = button.classList.toggle("is-selected");
    button.setAttribute("aria-pressed", String(isSelected));
  });
}

function tickClock() {
  const now = new Date();
  els.currentTime.textContent = formatTime(now);
  renderPredictions(now);
  updateActiveDuration();
}

function renderState() {
  const session = getSession();
  els.confirmationCard.classList.add("hidden");

  if (session) {
    showActive(session);
    return;
  }

  els.stateTitle.textContent = "Ready to sleep?";
  showOnly(els.idleView);
  clearInterval(activeTimer);
}

function startSleep() {
  const startTime = new Date().toISOString();
  localStorage.setItem(SESSION_KEY, JSON.stringify({ startTime }));
  els.startSleepButton.classList.remove("pulse-ready");
  renderState();
}

function showActive(session) {
  els.stateTitle.textContent = "Sleep in progress";
  els.startedAt.textContent = formatTime(new Date(session.startTime));
  showOnly(els.activeView);
  updateActiveDuration();
  clearInterval(activeTimer);
  activeTimer = setInterval(updateActiveDuration, 60000);
}

function endSleep() {
  const session = getSession();
  if (!session) {
    renderState();
    return;
  }

  const start = new Date(session.startTime);
  const wake = new Date();
  pendingSleep = { start, wake };
  setCorrectionInputs(start, wake);
  updateEndedDuration();

  els.stateTitle.textContent = "Sleep complete";
  els.saveStatus.textContent = "";
  showOnly(els.qualityView);
}

function reviewManualSleep() {
  const start = readDateTimeInput(els.manualStart.value);
  const wake = readDateTimeInput(els.manualWake.value);

  if (!start || !wake || wake <= start) {
    els.manualReviewButton.textContent = "Check the times";
    window.setTimeout(() => {
      els.manualReviewButton.textContent = "Continue";
    }, 1600);
    return;
  }

  pendingSleep = { start, wake, isManual: true };
  setCorrectionInputs(start, wake);
  updateEndedDuration();
  els.stateTitle.textContent = "Manual sleep";
  els.saveStatus.textContent = "";
  showOnly(els.qualityView);
}

function updateEndedDuration() {
  if (!pendingSleep) return;
  const start = readDateTimeInput(els.startCorrection.value) || pendingSleep.start;
  const wake = readDateTimeInput(els.wakeCorrection.value) || pendingSleep.wake;
  const minutes = Math.max(0, Math.round((wake - start) / 60000));
  els.endedDuration.textContent = formatDuration(minutes);
}

els.startCorrection.addEventListener("change", updateEndedDuration);
els.wakeCorrection.addEventListener("change", updateEndedDuration);

async function saveSleepEntry(quality) {
  const start = readDateTimeInput(els.startCorrection.value) || pendingSleep.start;
  const wake = readDateTimeInput(els.wakeCorrection.value) || pendingSleep.wake;
  const durationMinutes = Math.max(0, Math.round((wake - start) / 60000));

  const entry = {
    action: "addSleepEntry",
    date: getSleepLogDate(start),
    sleepStart: formatTime(start),
    wakeTime: formatTime(wake),
    durationMinutes,
    durationText: formatDuration(durationMinutes),
    quality,
    notes: buildNotesValue(),
    createdAt: wake.toISOString()
  };

  setSaving(true);
  els.saveStatus.textContent = "Saving...";

  try {
    await sendJsonRequest(entry);

    localStorage.removeItem(SESSION_KEY);
    pendingSleep = null;
    clearSelectedTags();
    els.confirmationCard.classList.remove("hidden");
    els.saveStatus.textContent = "";
    showOnly(els.idleView);
    els.stateTitle.textContent = "Ready to sleep?";
    fetchDashboard();
  } catch (error) {
    els.saveStatus.textContent = `Saving failed: ${error.message}. Your sleep session is still stored, so you can try again.`;
  } finally {
    setSaving(false);
  }
}

async function fetchDashboard() {
  els.dashboardLoading.classList.remove("hidden");
  els.dashboardError.classList.add("hidden");

  if (SCRIPT_URL.includes("PASTE_GOOGLE_APPS_SCRIPT")) {
    els.dashboardLoading.classList.add("hidden");
    els.dashboardError.textContent = "Paste your Google Apps Script Web App URL into script.js to load dashboard data.";
    els.dashboardError.classList.remove("hidden");
    renderDashboard([]);
    return;
  }

  try {
    const response = await fetch(`${SCRIPT_URL}?action=getSleepEntries&cacheBust=${Date.now()}`, {
      method: "GET",
      headers: {
        Accept: "application/json"
      }
    });
    const result = await parseJsonResponse(response);

    if (!result.success) {
      throw new Error(result.message || "Could not load sleep entries.");
    }

    renderDashboard(result.entries || []);
  } catch (error) {
    els.dashboardError.textContent = `Dashboard unavailable: ${error.message}`;
    els.dashboardError.classList.remove("hidden");
    renderDashboard([]);
  } finally {
    els.dashboardLoading.classList.add("hidden");
  }
}

async function sendJsonRequest(payload) {
  const response = await fetch(SCRIPT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
      Accept: "application/json"
    },
    body: JSON.stringify(payload)
  });

  const result = await parseJsonResponse(response);

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Request failed.");
  }

  return result;
}

async function parseJsonResponse(response) {
  const responseText = await response.text();

  try {
    return JSON.parse(responseText);
  } catch (error) {
    throw new Error(responseText || "Invalid response from Apps Script.");
  }
}

function renderDashboard(entries) {
  const sorted = entries
    .map(normalizeEntry)
    .filter(Boolean)
    .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

  els.dashboardContent.classList.remove("hidden");

  if (!sorted.length) {
    els.lastDuration.textContent = "--";
    els.lastMeta.textContent = "No entries yet";
    els.averageDuration.textContent = "--";
    els.averageMeta.textContent = "Last 7 days";
    els.goalComparison.textContent = "--";
    renderWeekStats([], getGoalHours() * 60);
    els.lastSevenList.innerHTML = "";
    renderHeatmap([], getGoalHours() * 60);
    els.insightText.textContent = "Add a sleep entry to see insights.";
    return;
  }

  const last = sorted[0];
  const recent = sorted.slice(0, 7);
  const averageMinutes = Math.round(recent.reduce((sum, entry) => sum + entry.durationMinutes, 0) / recent.length);
  const goalMinutes = getGoalHours() * 60;
  const goalDiff = last.durationMinutes - goalMinutes;

  els.lastDuration.textContent = last.durationText;
  els.lastMeta.textContent = `${qualityDisplay(last.quality, "No rating")} · ${last.sleepStart} to ${last.wakeTime}`;
  els.averageDuration.textContent = formatDuration(averageMinutes);
  els.averageMeta.textContent = `${recent.length} recent ${recent.length === 1 ? "entry" : "entries"}`;
  els.goalComparison.textContent = `${goalDiff >= 0 ? "+" : "-"}${formatDuration(Math.abs(goalDiff))}`;
  renderWeekStats(recent, goalMinutes);

  els.lastSevenList.innerHTML = recent.map((entry) => {
    const width = Math.min(100, Math.max(8, Math.round((entry.durationMinutes / goalMinutes) * 100)));
    return `
      <div class="day-row">
        <span class="day-name">${shortDate(entry.date)}</span>
        <span class="bar-track"><span class="bar-fill" style="--bar-width:${width}%"></span></span>
        <span class="day-value">${qualityEmoji(entry.quality)}${entry.durationText}</span>
      </div>
    `;
  }).join("");

  renderHeatmap(sorted, goalMinutes);
  els.insightText.textContent = makeInsight(last, averageMinutes, goalMinutes);
}

function renderHeatmap(entries, goalMinutes) {
  const today = startOfDay(new Date());
  const entriesByDate = new Map();

  entries.forEach((entry) => {
    const dayEntries = entriesByDate.get(entry.date) || [];
    dayEntries.push(entry);
    entriesByDate.set(entry.date, dayEntries);
  });

  const entryDates = [...entriesByDate.keys()].map(parseDateKey).filter(Boolean);
  const firstDate = entryDates.length ? entryDates.sort((a, b) => a - b)[0] : today;
  const firstMonth = new Date(firstDate.getFullYear(), firstDate.getMonth(), 1);
  const lastMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const months = [];
  let monthCursor = new Date(firstMonth);

  while (monthCursor <= lastMonth) {
    months.push(renderCalendarMonth(monthCursor, today, entriesByDate, goalMinutes));
    monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1);
  }

  els.sleepHeatmap.innerHTML = months.reverse().join("");
  els.heatmapRange.textContent = `${shortMonth(firstMonth)} ${firstMonth.getFullYear()} - ${shortMonth(today)} ${today.getFullYear()}`;
  els.heatmapDetail.textContent = "Tap a day to see the date.";
}

function renderCalendarMonth(monthDate, today, entriesByDate, goalMinutes) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = (firstDay.getDay() + 6) % 7;
  const cells = [];

  for (let index = 0; index < leadingBlanks; index += 1) {
    cells.push('<span class="calendar-empty"></span>');
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const cellDate = new Date(year, month, day);
    const dateKey = formatDateForSheet(cellDate);
    const dayEntries = entriesByDate.get(dateKey) || [];
    const entry = latestEntry(dayEntries);
    const isFuture = cellDate > today;
    const isToday = formatDateForSheet(cellDate) === formatDateForSheet(today);
    const level = entry && !isFuture ? heatmapLevel(entry.durationMinutes, goalMinutes) : 0;
    const detail = makeDayDetail(cellDate, dayEntries);

    cells.push(`
      <button
        class="heatmap-cell level-${level}${dayEntries.length > 1 ? " has-multiple" : ""}${isFuture ? " is-future" : ""}${isToday ? " is-today" : ""}"
        type="button"
        data-detail="${escapeAttribute(detail)}"
        aria-label="${escapeAttribute(detail)}"
      >${day}</button>
    `);
  }

  return `
    <article class="calendar-month">
      <div class="calendar-month-top">
        <h4>${monthLabel(monthDate)}</h4>
        <span>${monthSummaryLabel(year, month, entriesByDate)}</span>
      </div>
      <div class="calendar-weekdays" aria-hidden="true">
        <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
      </div>
      <div class="calendar-days">
        ${cells.join("")}
      </div>
    </article>
  `;
}

function showHeatmapDetail(event) {
  const cell = event.target.closest(".heatmap-cell");
  if (!cell) return;

  els.sleepHeatmap.querySelectorAll(".heatmap-cell.is-selected").forEach((selectedCell) => {
    selectedCell.classList.remove("is-selected");
  });
  cell.classList.add("is-selected");
  els.heatmapDetail.textContent = cell.dataset.detail;
}

function latestEntry(entries) {
  if (!entries.length) return null;

  return [...entries].sort((a, b) => {
    const aTime = new Date(a.createdAt || a.date).getTime();
    const bTime = new Date(b.createdAt || b.date).getTime();
    return bTime - aTime;
  })[0];
}

function makeDayDetail(date, entries) {
  if (!entries.length) {
    return `${longDate(date)} - no sleep entry`;
  }

  const ordered = [...entries].sort((a, b) => {
    const aTime = new Date(a.createdAt || a.date).getTime();
    const bTime = new Date(b.createdAt || b.date).getTime();
    return aTime - bTime;
  });
  const details = ordered.map((entry) => {
    const quality = entry.quality ? `, ${qualityDisplay(entry.quality)}` : "";
    return `${entry.sleepStart}-${entry.wakeTime}: ${entry.durationText}${quality}`;
  });

  return `${longDate(date)} - ${details.join(" | ")}`;
}

function monthSummaryLabel(year, month, entriesByDate) {
  const monthEntries = [];

  entriesByDate.forEach((entries, dateKey) => {
    const date = parseDateKey(dateKey);
    if (!date || date.getFullYear() !== year || date.getMonth() !== month) return;
    monthEntries.push(...entries);
  });

  if (!monthEntries.length) {
    return "No data";
  }

  const averageMinutes = Math.round(
    monthEntries.reduce((sum, entry) => sum + entry.durationMinutes, 0) / monthEntries.length
  );
  const loggedNights = new Set(
    monthEntries.map((entry) => entry.date)
  ).size;

  return `${loggedNights} nights · Avg ${formatDuration(averageMinutes)}`;
}

function renderWeekStats(entries, goalMinutes) {
  if (!entries.length) {
    els.weekLoggedCount.textContent = "0 nights";
    els.typicalBedtime.textContent = "--";
    els.bedtimeRange.textContent = "No entries yet";
    els.typicalWake.textContent = "--";
    els.wakeRange.textContent = "No entries yet";
    els.sleepDebt.textContent = "--";
    els.goalHitCount.textContent = "No goal data";
    return;
  }

  const bedtimes = entries.map((entry) => sleepTimeToMinutes(entry.sleepStart));
  const wakes = entries.map((entry) => clockTimeToMinutes(entry.wakeTime));
  const averageBedtime = average(bedtimes);
  const averageWake = average(wakes);
  const debtMinutes = entries.reduce((sum, entry) => sum + (entry.durationMinutes - goalMinutes), 0);
  const goalHits = entries.filter((entry) => entry.durationMinutes >= goalMinutes).length;

  els.weekLoggedCount.textContent = `${entries.length} ${entries.length === 1 ? "night" : "nights"}`;
  els.typicalBedtime.textContent = minutesToClock(averageBedtime);
  els.bedtimeRange.textContent = `Varies by ${formatCompactDuration(range(bedtimes))}`;
  els.typicalWake.textContent = minutesToClock(averageWake);
  els.wakeRange.textContent = `Varies by ${formatCompactDuration(range(wakes))}`;
  els.sleepDebt.textContent = `${debtMinutes >= 0 ? "+" : "-"}${formatDuration(Math.abs(debtMinutes))}`;
  els.goalHitCount.textContent = `${goalHits}/${entries.length} hit your goal`;
}

function heatmapLevel(minutes, goalMinutes) {
  if (!minutes) return 0;
  if (minutes < 300) return 1;
  if (minutes < 420) return 2;
  if (minutes < goalMinutes) return 3;
  return 4;
}

function renderPredictions(now) {
  const wakeTimes = ["08:00", "08:30", "09:00"];
  els.predictionGrid.innerHTML = wakeTimes.map((time) => {
    const wake = nextWakeDate(now, time);
    const minutes = Math.max(0, Math.round((wake - now) / 60000));
    return `
      <div class="prediction-card">
        <span>Wake at ${time}</span>
        <strong>${formatDuration(minutes)}</strong>
      </div>
    `;
  }).join("");
}

function updateActiveDuration() {
  const session = getSession();
  if (!session || els.activeView.classList.contains("hidden")) return;
  const start = new Date(session.startTime);
  const minutes = Math.max(0, Math.round((new Date() - start) / 60000));
  els.currentDuration.textContent = formatDuration(minutes);
}

function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session.startTime || Number.isNaN(new Date(session.startTime).getTime())) return null;
    return session;
  } catch {
    return null;
  }
}

function showOnly(panel) {
  [els.idleView, els.activeView, els.qualityView].forEach((view) => view.classList.add("hidden"));
  panel.classList.remove("hidden");
}

function setSaving(isSaving) {
  document.querySelectorAll(".quality-button").forEach((button) => {
    button.disabled = isSaving;
  });
}

function loadGoal() {
  els.goalInput.value = getGoalHours();
}

function saveGoal() {
  const nextValue = Number(els.goalInput.value);
  if (!Number.isFinite(nextValue) || nextValue < 4 || nextValue > 12) {
    els.goalInput.value = getGoalHours();
    return;
  }
  localStorage.setItem(GOAL_KEY, String(nextValue));
  fetchDashboard();
}

function getGoalHours() {
  const stored = Number(localStorage.getItem(GOAL_KEY));
  return Number.isFinite(stored) && stored > 0 ? stored : DEFAULT_GOAL_HOURS;
}

function normalizeEntry(entry) {
  const durationMinutes = Number(entry.durationMinutes || entry["Duration Minutes"]);
  if (!Number.isFinite(durationMinutes)) return null;

  return {
    date: entry.date || entry.Date || "",
    sleepStart: entry.sleepStart || entry["Sleep Start"] || "--",
    wakeTime: entry.wakeTime || entry["Wake Time"] || "--",
    durationMinutes,
    durationText: entry.durationText || entry["Duration Text"] || formatDuration(durationMinutes),
    quality: entry.quality || entry.Quality || "",
    notes: entry.notes || entry.Notes || "",
    createdAt: entry.createdAt || entry["Created At"] || ""
  };
}

function makeInsight(last, averageMinutes, goalMinutes) {
  if (last.durationMinutes < goalMinutes) {
    return `Your last sleep was under your ${formatDuration(goalMinutes)} goal.`;
  }
  if (averageMinutes >= goalMinutes) {
    return `Your average this week is ${formatDuration(averageMinutes)}.`;
  }
  if (last.quality) {
    return `You rated your last sleep as ${qualities[last.quality]?.label || last.quality}.`;
  }
  return "You sleep best around 7-8 hours.";
}

function nextWakeDate(now, hhmm) {
  const [hours, minutes] = hhmm.split(":").map(Number);
  const wake = new Date(now);
  wake.setHours(hours, minutes, 0, 0);
  if (wake <= now) wake.setDate(wake.getDate() + 1);
  return wake;
}

function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

function formatTime(date) {
  return new Intl.DateTimeFormat([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

function formatDateForSheet(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getSleepLogDate(startDate) {
  const sleepDate = startOfDay(startDate);

  if (startDate.getHours() < 12) {
    sleepDate.setDate(sleepDate.getDate() - 1);
  }

  return formatDateForSheet(sleepDate);
}

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function setCorrectionInputs(start, wake) {
  els.startCorrection.value = toDateTimeLocalValue(start);
  els.wakeCorrection.value = toDateTimeLocalValue(wake);
  els.noteInput.value = "";
  clearSelectedTags();
}

function toDateTimeLocalValue(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function readDateTimeInput(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildNotesValue() {
  const note = els.noteInput.value.trim();
  const tags = getSelectedTags();

  if (!tags.length) return note;
  const tagText = `tags: ${tags.join(", ")}`;
  return note ? `${tagText} | ${note}` : tagText;
}

function getSelectedTags() {
  return [...els.tagGrid.querySelectorAll(".tag-button.is-selected")]
    .map((button) => button.dataset.tag);
}

function clearSelectedTags() {
  els.tagGrid.querySelectorAll(".tag-button.is-selected").forEach((button) => {
    button.classList.remove("is-selected");
    button.setAttribute("aria-pressed", "false");
  });
}

function clockTimeToMinutes(value) {
  const match = String(value).match(/(\d{1,2}):(\d{2})/);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}

function sleepTimeToMinutes(value) {
  const minutes = clockTimeToMinutes(value);
  return minutes < 12 * 60 ? minutes + 24 * 60 : minutes;
}

function minutesToClock(totalMinutes) {
  const rounded = Math.round(totalMinutes) % (24 * 60);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function range(values) {
  if (!values.length) return 0;
  return Math.max(...values) - Math.min(...values);
}

function formatCompactDuration(totalMinutes) {
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  if (!hours) return `${minutes}m`;
  if (!minutes) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

function shortDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "--";
  return new Intl.DateTimeFormat([], { weekday: "short" }).format(date);
}

function shortMonth(date) {
  return new Intl.DateTimeFormat([], { month: "short" }).format(date);
}

function monthLabel(date) {
  return new Intl.DateTimeFormat([], { month: "long", year: "numeric" }).format(date);
}

function longDate(date) {
  return new Intl.DateTimeFormat([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function parseDateKey(value) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function escapeAttribute(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return entities[character];
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return entities[character];
  });
}

function qualityEmoji(value) {
  return qualities[value]?.emoji ? `${qualities[value].emoji} ` : "";
}

function qualityDisplay(value, fallback = "") {
  const quality = qualities[value];
  if (quality) return `${quality.emoji} ${quality.label}`;
  return fallback;
}

init();
