import { addEntry, getAuth } from "./api.js";
import { EVENING_HOUR, NIGHT_END_HOUR, STALE_NAP_MINUTES, STALE_SLEEP_MINUTES } from "./config.js";
import { rebuildEntries, refreshEntries, subscribeEntries, upsertLocalEntry } from "./entries-store.js";
import { QUALITIES, TAGS, buildEntryPayload, buildNotes } from "./lib/entries.js";
import { pickSome } from "./lib/routines.js";
import { addMinutes, clockTime, formatDuration, greetingFor, minutesBetween, parseDateTimeLocal, toDateTimeLocalValue } from "./lib/time.js";
import { completeNightRoutine, initNightRoutine, isNightRoutineEnabled, prepareNightRoutine } from "./night-routine.js";
import { getRoutines, subscribePrefs } from "./prefs.js";
import { enqueue } from "./queue.js";
import { KEYS, readJson, remove, writeJson } from "./storage.js";
import { initToday, renderToday } from "./today.js";
import { $, $$, confirmButton, escapeHtml, show, toast, withBusy } from "./ui.js";

// The home card is a small state machine:
//   idle → night routine → active → review → (morning routine) → idle
//   idle → active (nap) → review → idle
//   idle → review (logging a past entry)
// An active session lives in localStorage so it survives closing the app.

const els = {
  greeting: $("#greeting"),
  clock: $("#clock"),
  views: {
    idle: $("#idleView"),
    nightRoutine: $("#nightRoutineView"),
    active: $("#activeView"),
    review: $("#reviewView"),
    morning: $("#morningView")
  },
  primaryAction: $("#primaryActionButton"),
  secondaryAction: $("#secondaryActionButton"),
  logPast: $("#logPastButton"),
  nightRoutineBack: $("#nightRoutineBackButton"),
  nightRoutineStatus: $("#nightRoutineStatus"),
  completeNightRoutine: $("#completeNightRoutineButton"),
  activeLabel: $("#activeLabel"),
  activeElapsed: $("#activeElapsed"),
  activeStarted: $("#activeStarted"),
  staleActiveHint: $("#staleActiveHint"),
  endSession: $("#endSessionButton"),
  discardSession: $("#discardSessionButton"),
  reviewBack: $("#reviewBackButton"),
  reviewLabel: $("#reviewLabel"),
  reviewVerb: $("#reviewVerb"),
  reviewDuration: $("#reviewDuration"),
  staleReviewHint: $("#staleReviewHint"),
  reviewDetails: $("#reviewDetails"),
  reviewStart: $("#reviewStartInput"),
  reviewWake: $("#reviewWakeInput"),
  wakeAdjustRow: $("#wakeAdjustRow"),
  reviewNote: $("#reviewNoteInput"),
  tagRow: $("#tagRow"),
  reviewQualityGrid: $("#reviewQualityGrid"),
  morningHeading: $("#morningHeading"),
  morningTaskList: $("#morningTaskList"),
  morningStatus: $("#morningStatus"),
  morningSkip: $("#morningSkipButton")
};

let currentView = "idle";
let review = null;
let lastRenderedMinute = -1;

export function initHome({ openLogPast }) {
  initToday({ onLogLastNight: () => openLogPast("sleep") });
  initNightRoutine();

  els.reviewQualityGrid.innerHTML = Object.entries(QUALITIES)
    .map(([value, quality]) => `
      <button class="quality-button" type="button" data-quality="${value}">
        <span class="quality-emoji" aria-hidden="true">${quality.emoji}</span>${quality.label}
      </button>
    `)
    .join("");

  els.tagRow.innerHTML = TAGS
    .map((tag) => `<button class="chip" type="button" data-tag="${tag.value}" aria-pressed="false">${tag.label}</button>`)
    .join("");

  els.primaryAction.addEventListener("click", () => runAction(els.primaryAction.dataset.action));
  els.secondaryAction.addEventListener("click", () => runAction(els.secondaryAction.dataset.action));
  els.logPast.addEventListener("click", () => openLogPast());

  els.nightRoutineBack.addEventListener("click", () => setView("idle"));
  els.views.nightRoutine.addEventListener("change", () => show(els.nightRoutineStatus, false));
  els.completeNightRoutine.addEventListener("click", finishNightRoutine);

  els.endSession.addEventListener("click", endSession);
  confirmButton(els.discardSession, {
    confirmLabel: "Tap again to discard",
    onConfirm: () => {
      remove(KEYS.session);
      toast("Session discarded");
      setView("idle");
    }
  });

  els.reviewBack.addEventListener("click", () => setView(review?.fromSession ? "active" : "idle"));
  els.reviewStart.addEventListener("input", updateReviewDuration);
  els.reviewWake.addEventListener("input", updateReviewDuration);
  els.wakeAdjustRow.addEventListener("click", handleWakeAdjust);
  els.tagRow.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-tag]");
    if (!chip) return;
    chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
  });
  els.reviewQualityGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-quality]");
    if (button) saveReview(button);
  });

  els.morningTaskList.addEventListener("change", handleMorningTask);
  els.morningSkip.addEventListener("click", () => setView("idle"));

  const rerenderIdle = () => {
    if (currentView === "idle") renderIdle();
  };
  subscribeEntries(rerenderIdle);
  subscribePrefs(rerenderIdle);
}

// Shows whatever matches the stored state: an active session, or idle.
export function renderHome() {
  if (currentView === "review" || currentView === "morning" || currentView === "nightRoutine") return;
  setView(getActiveSession() ? "active" : "idle");
}

export function resetHome() {
  currentView = "idle";
  review = null;
}

export function tick(now = new Date()) {
  els.clock.textContent = clockTime(now);
  els.greeting.textContent = greetingFor(now);

  const minute = now.getHours() * 60 + now.getMinutes();
  if (minute === lastRenderedMinute) return;
  lastRenderedMinute = minute;

  if (currentView === "idle") renderIdle(now);
  if (currentView === "active") renderActive(now);
}

// Home Screen shortcuts / iOS Shortcuts: index.html?quickstart=sleep|nap|end
export function handleQuickstart(action) {
  const session = getActiveSession();
  if ((action === "sleep" || action === "nap") && !session) runAction(action);
  else if (action === "end" && session) endSession();
}

// Called by the "Log past" sheet once the user picked times.
export function reviewPastEntry({ entryType, start, wake }) {
  showReview({ entryType, start, wake, fromSession: false });
}

function setView(name) {
  currentView = name;
  Object.entries(els.views).forEach(([key, view]) => show(view, key === name));
  lastRenderedMinute = -1;
  if (name === "idle") renderIdle();
  if (name === "active") renderActive();
}

function runAction(action) {
  if (action === "sleep") startSleep();
  if (action === "nap") startNap();
}

function isNightTime(now) {
  const hour = now.getHours();
  return hour >= EVENING_HOUR || hour < NIGHT_END_HOUR;
}

function renderIdle(now = new Date()) {
  const night = isNightTime(now);
  setAction(els.primaryAction, night ? "sleep" : "nap", night ? "Start sleep" : "Start nap");
  setAction(els.secondaryAction, night ? "nap" : "sleep", night ? "Start nap" : "Start sleep");
  els.primaryAction.classList.toggle("pulse", night);
  renderToday(now, { night });
}

function setAction(button, action, label) {
  button.dataset.action = action;
  button.textContent = label;
}

// ---------- Sessions ----------

function getActiveSession() {
  const session = readJson(KEYS.session, null);
  if (!session?.startTime || Number.isNaN(new Date(session.startTime).getTime())) return null;
  return session;
}

function startNap() {
  writeJson(KEYS.session, { startTime: new Date().toISOString(), entryType: "nap" });
  toast("Nap started. Rest well.", { type: "success" });
  setView("active");
}

function startSleep() {
  if (!isNightRoutineEnabled()) {
    beginSleepTracking({ mood: "", reflection: "", reflectionPrompt: "" });
    return;
  }
  const { focus } = prepareNightRoutine();
  setView("nightRoutine");
  if (focus) setTimeout(() => focus.focus(), 120);
}

function finishNightRoutine() {
  const result = completeNightRoutine();
  if (result) beginSleepTracking(result);
}

function beginSleepTracking({ mood, reflection, reflectionPrompt }) {
  writeJson(KEYS.session, {
    startTime: new Date().toISOString(),
    entryType: "sleep",
    mood,
    nightReflection: reflection,
    reflectionPrompt
  });
  toast("Tracking started. Oyasumi 🌙", { type: "success" });
  setView("active");
}

function renderActive(now = new Date()) {
  const session = getActiveSession();
  if (!session) {
    setView("idle");
    return;
  }

  const isNap = session.entryType === "nap";
  const start = new Date(session.startTime);
  const minutes = minutesBetween(start, now);

  els.views.active.dataset.type = isNap ? "nap" : "sleep";
  els.activeLabel.textContent = isNap ? "Napping" : "Sleeping";
  els.activeElapsed.textContent = formatDuration(minutes);
  els.activeStarted.textContent = `Started ${clockTime(start)}`;
  els.endSession.textContent = isNap ? "End nap" : "I'm awake";
  show(els.staleActiveHint, minutes >= (isNap ? STALE_NAP_MINUTES : STALE_SLEEP_MINUTES));
}

function endSession() {
  const session = getActiveSession();
  if (!session) {
    setView("idle");
    return;
  }

  showReview({
    entryType: session.entryType === "nap" ? "nap" : "sleep",
    start: new Date(session.startTime),
    wake: new Date(),
    mood: session.mood || "",
    reflection: session.nightReflection || "",
    reflectionPrompt: session.reflectionPrompt || "",
    fromSession: true
  });
}

// ---------- Review ----------

function showReview(next) {
  review = next;
  const isNap = next.entryType === "nap";
  const minutes = minutesBetween(next.start, next.wake);
  const stale = next.fromSession && minutes >= (isNap ? STALE_NAP_MINUTES : STALE_SLEEP_MINUTES);

  els.reviewLabel.textContent = next.fromSession
    ? (isNap ? "Nap complete" : "Ohayō · good morning")
    : (isNap ? "Past nap" : "Past night");
  els.reviewVerb.textContent = isNap ? "napped" : "slept";
  els.reviewStart.value = toDateTimeLocalValue(next.start);
  els.reviewWake.value = toDateTimeLocalValue(next.wake);
  els.reviewNote.value = "";
  $$("[data-tag]", els.tagRow).forEach((chip) => chip.setAttribute("aria-pressed", "false"));
  show(els.staleReviewHint, stale);
  els.reviewDetails.open = stale;
  updateReviewDuration();
  setView("review");

  if (stale) setTimeout(() => els.reviewWake.focus(), 120);
}

function readReviewTimes() {
  return {
    start: parseDateTimeLocal(els.reviewStart.value) || review.start,
    wake: parseDateTimeLocal(els.reviewWake.value) || review.wake
  };
}

function updateReviewDuration() {
  if (!review) return;
  const { start, wake } = readReviewTimes();
  els.reviewDuration.textContent = wake > start ? formatDuration(minutesBetween(start, wake)) : "--";
}

function handleWakeAdjust(event) {
  const chip = event.target.closest(".chip");
  if (!chip || !review) return;

  const { start, wake } = readReviewTimes();
  let next = chip.dataset.adjustNow ? new Date() : addMinutes(wake, Number(chip.dataset.adjustMinutes) || 0);
  const floor = addMinutes(start, 1);
  if (next < floor) next = floor;

  els.reviewWake.value = toDateTimeLocalValue(next);
  updateReviewDuration();
}

async function saveReview(qualityButton) {
  const { start, wake } = readReviewTimes();

  if (wake <= start) {
    els.reviewDetails.open = true;
    toast("Wake time has to be after the start time.", { type: "error" });
    return;
  }

  const tags = $$("[data-tag][aria-pressed='true']", els.tagRow).map((chip) => chip.dataset.tag);
  const payload = buildEntryPayload({
    entryType: review.entryType,
    start,
    wake,
    quality: qualityButton.dataset.quality,
    notes: buildNotes(tags, els.reviewNote.value.trim(), review.mood),
    reflection: review.reflection,
    reflectionPrompt: review.reflectionPrompt
  });
  const label = payload.entryType === "nap" ? "Nap" : "Sleep";
  const buttons = [qualityButton, ...$$(".quality-button", els.reviewQualityGrid).filter((button) => button !== qualityButton)];

  await withBusy(buttons, async () => {
    try {
      await addEntry(payload);
      upsertLocalEntry(payload);
      toast(`${label} saved · ${payload.durationText}`, { type: "success" });
      const auth = getAuth();
      if (auth) refreshEntries(auth.profile);
    } catch (error) {
      // Only a rejection from the server keeps you on this screen. Being
      // offline, logged out or on an outdated backend queues the entry so
      // the night is never lost.
      if (error.kind === "server") {
        toast(`Couldn't save: ${error.message}`, { type: "error" });
        return;
      }
      enqueue(payload);
      rebuildEntries();
      toast(
        error.kind === "network" ? "Saved on this phone. It'll sync when you're back online." : `Saved on this phone for now. ${error.message}`,
        { type: error.kind === "network" ? "info" : "error" }
      );
    }
    finishReview(payload.entryType);
  });
}

function finishReview(entryType) {
  if (review?.fromSession) remove(KEYS.session);
  review = null;

  if (entryType === "sleep" && showMorningRoutine()) return;
  setView("idle");
}

// ---------- Morning routine ----------

// Returns false when there's nothing to show (disabled or empty).
function showMorningRoutine() {
  const { morning } = getRoutines();
  const tasks = [...morning.tasks, ...pickSome(morning.exercises, morning.exerciseCount)];
  if (!morning.enabled || !tasks.length) return false;

  els.morningHeading.textContent = morning.heading || "Start the day gently.";
  els.morningTaskList.innerHTML = tasks
    .map((task) => `<label class="task"><input type="checkbox"><span>${escapeHtml(task)}</span></label>`)
    .join("");
  els.morningStatus.textContent = "Tick each one, then leave the phone here.";
  els.views.morning.classList.remove("is-complete");
  setView("morning");
  return true;
}

function handleMorningTask() {
  const boxes = $$("input[type='checkbox']", els.morningTaskList);
  const done = boxes.filter((box) => box.checked).length;
  els.morningStatus.textContent = `${done}/${boxes.length} done`;

  if (done === boxes.length) {
    els.views.morning.classList.add("is-complete");
    els.morningStatus.textContent = "Done. Phone down. ☀️";
    setTimeout(() => {
      if (currentView === "morning") setView("idle");
    }, 1400);
  }
}
