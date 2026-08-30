const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwGGMwYgKfBB0PZ0FoXbPKSvn15IjWAgg9K4OEni_Mo3HQg9m9A0YAc41KA4h7Fe3sAlg/exec";

const SESSION_KEY = "sleepSession";
const GOAL_KEY = "sleepGoalHours";
const THEME_KEY = "sleepTheme";
const AUTH_KEY = "sleepProfileSession";
const MORNING_ROUTINE_KEY = "morningRoutineEnabled";
const PENDING_QUEUE_KEY = "sleepPendingEntries";
const DEFAULT_GOAL_HOURS = 8;
const SLEEP_UNLOCK_HOUR = 20;
const STALE_SLEEP_MINUTES = 11 * 60;
const STALE_NAP_MINUTES = 150;
const THEMES = ["classic", "tva", "moonlight", "sunrise", "pastel", "neon"];

// DEBUG AUTO-REFRESH:
// Set this to false, or comment out startDebugAutoRefresh() in init(), when you do not want the page to reload.
const DEBUG_AUTO_REFRESH = false;
const DEBUG_AUTO_REFRESH_MS = 10000;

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

const requiredWakeTasks = [
  "Drink a glass of water.",
  "Open the window or step into natural light."
];

const wakeExercises = [
  "Neck rolls: 5 slow circles each direction.",
  "Shoulder rolls: 10 backward, 10 forward.",
  "Cat-cow stretch: 6 slow breaths.",
  "Standing forward fold: 5 relaxed breaths.",
  "Calf raises: 15 slow reps.",
  "Hip circles: 8 each direction.",
  "Bodyweight squats: 8 easy reps.",
  "Chest opener: clasp hands behind back for 5 breaths.",
  "Ankle circles: 8 each direction.",
  "One minute of quiet breathing before leaving the room."
];

const nightStretches = [
  "Forward fold: 6 slow breaths.",
  "Child's pose: 8 slow breaths.",
  "Legs up the wall: 1 quiet minute.",
  "Neck release: 4 slow breaths each side.",
  "Seated twist: 5 breaths each side.",
  "Chest opener: clasp hands behind back for 6 breaths.",
  "Happy baby pose: 6 slow breaths.",
  "Butterfly stretch: 8 slow breaths."
];

const reflectionPrompts = [
  "One small win from today:",
  "One thing I am grateful for today:",
  "One thing I handled today:",
  "One thing I want to let go of tonight:",
  "One thing that made me smile:",
  "One thing I learned today:",
  "One thing I want to remember from today:",
  "One kind thing I did or noticed today:"
];

const els = {
  authGate: document.querySelector("#authGate"),
  appContent: document.querySelectorAll(".app-content"),
  authTitle: document.querySelector("#authTitle"),
  authDescription: document.querySelector("#authDescription"),
  authPanelTitle: document.querySelector("#authPanelTitle"),
  authProfileInput: document.querySelector("#authProfileInput"),
  authPinInput: document.querySelector("#authPinInput"),
  authSubmitButton: document.querySelector("#authSubmitButton"),
  authModeButton: document.querySelector("#authModeButton"),
  authStatus: document.querySelector("#authStatus"),
  stateTitle: document.querySelector("#stateTitle"),
  currentTime: document.querySelector("#currentTime"),
  idleView: document.querySelector("#idleView"),
  sleepWindowPanel: document.querySelector("#sleepWindowPanel"),
  napPanel: document.querySelector("#napPanel"),
  nightRoutineView: document.querySelector("#nightRoutineView"),
  activeView: document.querySelector("#activeView"),
  qualityView: document.querySelector("#qualityView"),
  predictionGrid: document.querySelector("#predictionGrid"),
  settingsButton: document.querySelector("#settingsButton"),
  settingsPage: document.querySelector("#settingsPage"),
  closeSettingsButton: document.querySelector("#closeSettingsButton"),
  startSleepButton: document.querySelector("#startSleepButton"),
  startNapButton: document.querySelector("#startNapButton"),
  completeNightRoutineButton: document.querySelector("#completeNightRoutineButton"),
  reflectionPrompt: document.querySelector("#reflectionPrompt"),
  reflectionInput: document.querySelector("#reflectionInput"),
  nightStretchCheck: document.querySelector("#nightStretchCheck"),
  nightStretchText: document.querySelector("#nightStretchText"),
  phoneAwayCheck: document.querySelector("#phoneAwayCheck"),
  nightRoutineStatus: document.querySelector("#nightRoutineStatus"),
  endSleepButton: document.querySelector("#endSleepButton"),
  manualStart: document.querySelector("#manualStart"),
  manualWake: document.querySelector("#manualWake"),
  manualReviewButton: document.querySelector("#manualReviewButton"),
  manualNapStart: document.querySelector("#manualNapStart"),
  manualNapWake: document.querySelector("#manualNapWake"),
  manualNapReviewButton: document.querySelector("#manualNapReviewButton"),
  startedAt: document.querySelector("#startedAt"),
  currentDuration: document.querySelector("#currentDuration"),
  staleActiveHint: document.querySelector("#staleActiveHint"),
  staleSaveHint: document.querySelector("#staleSaveHint"),
  resultVerb: document.querySelector("#resultVerb"),
  endedDuration: document.querySelector("#endedDuration"),
  correctionPanel: document.querySelector("#correctionPanel"),
  startCorrection: document.querySelector("#startCorrection"),
  wakeCorrection: document.querySelector("#wakeCorrection"),
  wakeAdjustRow: document.querySelector(".wake-adjust-row"),
  noteInput: document.querySelector("#noteInput"),
  tagGrid: document.querySelector("#tagGrid"),
  qualityGrid: document.querySelector("#qualityGrid"),
  saveStatus: document.querySelector("#saveStatus"),
  confirmationCard: document.querySelector("#confirmationCard"),
  wakeRoutineCard: document.querySelector("#wakeRoutineCard"),
  wakeRoutineList: document.querySelector("#wakeRoutineList"),
  wakeRoutineStatus: document.querySelector("#wakeRoutineStatus"),
  goalInput: document.querySelector("#goalInput"),
  currentProfileName: document.querySelector("#currentProfileName"),
  logoutButton: document.querySelector("#logoutButton"),
  themeToggle: document.querySelector("#themeToggle"),
  morningRoutineToggle: document.querySelector("#morningRoutineToggle"),
  dashboardLoading: document.querySelector("#dashboardLoading"),
  dashboardError: document.querySelector("#dashboardError"),
  dashboardContent: document.querySelector("#dashboardContent"),
  lastDuration: document.querySelector("#lastDuration"),
  lastMeta: document.querySelector("#lastMeta"),
  averageDuration: document.querySelector("#averageDuration"),
  averageMeta: document.querySelector("#averageMeta"),
  todayNapDuration: document.querySelector("#todayNapDuration"),
  todayNapMeta: document.querySelector("#todayNapMeta"),
  goalComparison: document.querySelector("#goalComparison"),
  sleepStreak: document.querySelector("#sleepStreak"),
  sleepStreakMeta: document.querySelector("#sleepStreakMeta"),
  reflectionStreak: document.querySelector("#reflectionStreak"),
  reflectionStreakMeta: document.querySelector("#reflectionStreakMeta"),
  weeklyNapTotal: document.querySelector("#weeklyNapTotal"),
  weeklyNapMeta: document.querySelector("#weeklyNapMeta"),
  weekLoggedCount: document.querySelector("#weekLoggedCount"),
  typicalBedtime: document.querySelector("#typicalBedtime"),
  bedtimeRange: document.querySelector("#bedtimeRange"),
  typicalWake: document.querySelector("#typicalWake"),
  wakeRange: document.querySelector("#wakeRange"),
  sleepDebt: document.querySelector("#sleepDebt"),
  goalHitCount: document.querySelector("#goalHitCount"),
  regularityScore: document.querySelector("#regularityScore"),
  regularityMeta: document.querySelector("#regularityMeta"),
  sleepTrend: document.querySelector("#sleepTrend"),
  bedtimeTrend: document.querySelector("#bedtimeTrend"),
  wakeTrend: document.querySelector("#wakeTrend"),
  lastSevenList: document.querySelector("#lastSevenList"),
  reflectionList: document.querySelector("#reflectionList"),
  sleepHeatmap: document.querySelector("#sleepHeatmap"),
  heatmapRange: document.querySelector("#heatmapRange"),
  heatmapDetail: document.querySelector("#heatmapDetail"),
  insightText: document.querySelector("#insightText"),
  heroEyebrow: document.querySelector(".hero-title-block .eyebrow"),
  dashboardEyebrow: document.querySelector(".dashboard-card .section-heading .eyebrow"),
  heatmapLabel: document.querySelector(".heatmap-heading .mini-label"),
  heatmapTitle: document.querySelector("#heatmapTitle"),
  wakeRoutineLabel: document.querySelector(".wake-routine-heading span"),
  confirmationTitle: document.querySelector("#confirmationCard strong"),
  confirmationText: document.querySelector("#confirmationCard span"),
  offlineBanner: document.querySelector("#offlineBanner"),
  offlineBannerText: document.querySelector("#offlineBannerText"),
  editEntryOverlay: document.querySelector("#editEntryOverlay"),
  editEntryTitle: document.querySelector("#editEntryTitle"),
  editEntryCloseButton: document.querySelector("#editEntryCloseButton"),
  editEntryDate: document.querySelector("#editEntryDate"),
  editEntryStart: document.querySelector("#editEntryStart"),
  editEntryWake: document.querySelector("#editEntryWake"),
  editQualityGrid: document.querySelector("#editQualityGrid"),
  editEntryNote: document.querySelector("#editEntryNote"),
  editEntryStatus: document.querySelector("#editEntryStatus"),
  editEntrySaveButton: document.querySelector("#editEntrySaveButton"),
  editEntryDeleteButton: document.querySelector("#editEntryDeleteButton")
};

let pendingSleep = null;
let activeTimer = null;
let authSession = null;
let pendingNightRoutine = null;
let authMode = "create";
let entriesById = new Map();
let editingEntry = null;
let deleteArmed = false;
let deleteArmTimer = null;

function init() {
  loadTheme();
  renderQualityButtons();
  renderTagButtons();
  renderEditQualityButtons();
  bindEvents();
  loadGoal();
  loadMorningRoutineSetting();
  tickClock();
  setInterval(tickClock, 1000);
  loadAuthSession();
  startDebugAutoRefresh();
  registerServiceWorker();
  window.addEventListener("online", handleConnectivityChange);
  window.addEventListener("offline", handleConnectivityChange);
  updateOfflineBanner();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (window.location.protocol === "file:") return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {
      // Offline install isn't critical to core functionality; fail quietly.
    });
  });
}

function handleConnectivityChange() {
  updateOfflineBanner();
  if (navigator.onLine) {
    flushPendingEntries();
  }
}

function startDebugAutoRefresh() {
  if (!DEBUG_AUTO_REFRESH) return;

  window.setTimeout(() => {
    window.location.reload();
  }, DEBUG_AUTO_REFRESH_MS);
}

function bindEvents() {
  els.authSubmitButton.addEventListener("click", handleAuthSubmit);
  els.authModeButton.addEventListener("click", toggleAuthMode);
  els.authProfileInput.addEventListener("keydown", handleAuthKeydown);
  els.authPinInput.addEventListener("keydown", handleAuthKeydown);
  els.logoutButton.addEventListener("click", logout);
  els.settingsButton.addEventListener("click", openSettings);
  els.closeSettingsButton.addEventListener("click", closeSettings);
  els.startSleepButton.addEventListener("click", startSleep);
  els.startNapButton.addEventListener("click", startNap);
  els.completeNightRoutineButton.addEventListener("click", completeNightRoutine);
  els.endSleepButton.addEventListener("click", endSleep);
  els.manualReviewButton.addEventListener("click", reviewManualSleep);
  els.manualNapReviewButton.addEventListener("click", reviewManualNap);
  els.wakeAdjustRow.addEventListener("click", handleWakeAdjustClick);
  els.wakeRoutineList.addEventListener("change", handleWakeRoutineCheck);
  els.goalInput.addEventListener("change", saveGoal);
  els.themeToggle.addEventListener("click", handleThemeClick);
  els.morningRoutineToggle.addEventListener("change", saveMorningRoutineSetting);
  els.sleepHeatmap.addEventListener("click", showHeatmapDetail);
  els.heatmapDetail.addEventListener("click", handleEditTriggerClick);
  els.lastSevenList.addEventListener("click", handleEditTriggerClick);
  els.lastSevenList.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    handleEditTriggerClick(event);
  });
  els.editEntryCloseButton.addEventListener("click", closeEditEntry);
  els.editEntryOverlay.addEventListener("click", (event) => {
    if (event.target === els.editEntryOverlay) closeEditEntry();
  });
  els.editEntrySaveButton.addEventListener("click", saveEditedEntry);
  els.editEntryDeleteButton.addEventListener("click", handleDeleteEditedEntry);
}

function handleEditTriggerClick(event) {
  const trigger = event.target.closest("[data-entry-id]");
  if (!trigger) return;

  const entry = entriesById.get(trigger.dataset.entryId);
  if (entry) openEditEntry(entry);
}

function loadAuthSession() {
  try {
    const rawSession = localStorage.getItem(AUTH_KEY);
    authSession = rawSession ? JSON.parse(rawSession) : null;
  } catch {
    authSession = null;
  }

  if (authSession?.profile && authSession?.pin) {
    showApp();
  } else {
    showAuth();
  }
}

function handleAuthKeydown(event) {
  if (event.key === "Enter") {
    handleAuthSubmit();
  }
}

function toggleAuthMode() {
  authMode = authMode === "create" ? "login" : "create";
  renderAuthMode();
  setAuthStatus("");
  els.authPinInput.value = "";
  els.authPinInput.focus();
}

function renderAuthMode() {
  const isCreate = authMode === "create";
  els.authTitle.textContent = isCreate ? "First login?" : "Welcome back";
  els.authDescription.textContent = isCreate
    ? "Create a private sleep profile. Next time, you can log in with the same name and PIN."
    : "Log in with your profile name and PIN to load your own sleep sheet.";
  els.authPanelTitle.textContent = isCreate ? "Create your profile" : "Log in";
  els.authPinInput.autocomplete = isCreate ? "new-password" : "current-password";
  els.authPinInput.placeholder = isCreate ? "Choose a PIN" : "Your PIN";
  els.authSubmitButton.textContent = isCreate ? "Create profile" : "Log in";
  els.authModeButton.textContent = isCreate
    ? "Already have an account? Log in"
    : "New here? Create a profile";
}

async function handleAuthSubmit() {
  const profile = els.authProfileInput.value.trim();
  const pin = els.authPinInput.value.trim();

  if (!profile || !pin) {
    setAuthStatus("Enter your profile name and PIN.", "error");
    return;
  }

  if (authMode === "create" && pin.length < 4) {
    setAuthStatus("Use at least 4 digits for the PIN.", "error");
    return;
  }

  const action = authMode === "create" ? "createProfile" : "loginProfile";
  const loadingText = authMode === "create" ? "Creating profile..." : "Logging in...";
  await authenticateProfile(action, profile, pin, loadingText);
}

async function authenticateProfile(action, profile, pin, loadingText) {
  setAuthStatus(loadingText, "loading");
  setAuthButtons(true);

  try {
    const result = await sendJsonRequest({ action, profile, pin });
    authSession = {
      profile: result.profile || profile,
      pin
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(authSession));
    els.authPinInput.value = "";
    setAuthStatus("");
    showApp();
  } catch (error) {
    setAuthStatus(authErrorMessage(error), "error");
  } finally {
    setAuthButtons(false);
  }
}

function authErrorMessage(error) {
  const message = error.message || "Authentication failed.";

  if (/wrong pin|profile not found/i.test(message)) {
    return "Profile name or PIN is wrong. Check both and try again.";
  }

  if (/already exists/i.test(message)) {
    return "That profile already exists. Use Log in instead.";
  }

  return message;
}

function logout() {
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(SESSION_KEY);
  authSession = null;
  closeSettings();
  showAuth();
}

function showAuth() {
  els.authGate.classList.remove("hidden");
  els.appContent.forEach((section) => section.classList.add("hidden"));
  els.dashboardLoading.classList.add("hidden");
  renderAuthMode();
}

function showApp() {
  els.authGate.classList.add("hidden");
  els.appContent.forEach((section) => section.classList.remove("hidden"));
  els.settingsPage.classList.add("hidden");
  els.currentProfileName.textContent = authSession.profile;
  renderState();
  fetchDashboard();
  handleQuickstart();
  flushPendingEntries();
}

// Lets a Home Screen shortcut, iOS Shortcut, or bookmark jump straight into
// an action instead of opening the app and tapping through it manually.
// e.g. index.html?quickstart=nap starts a nap with zero extra taps.
function handleQuickstart() {
  const params = new URLSearchParams(window.location.search);
  const quickstart = params.get("quickstart");
  if (!quickstart) return;

  window.history.replaceState({}, "", window.location.pathname);

  const session = getSession();

  if (quickstart === "nap" && !session) {
    startNap();
  } else if (quickstart === "sleep" && !session) {
    startSleep();
  } else if (quickstart === "end" && session) {
    endSleep();
  }
}

function setAuthStatus(message, state = "") {
  els.authStatus.textContent = message;
  els.authStatus.classList.toggle("hidden", !message);
  els.authStatus.dataset.state = state;
}

function setAuthButtons(isLoading) {
  els.authSubmitButton.disabled = isLoading;
  els.authModeButton.disabled = isLoading;
}

function getAuthPayload() {
  if (!authSession?.profile || !authSession?.pin) {
    throw new Error("Please log in again.");
  }

  return {
    profile: authSession.profile,
    pin: authSession.pin
  };
}

function openSettings() {
  els.settingsPage.classList.remove("hidden");
  els.settingsPage.scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeSettings() {
  els.settingsPage.classList.add("hidden");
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

function renderEditQualityButtons() {
  els.editQualityGrid.innerHTML = Object.entries(qualities)
    .map(([value, quality]) => `
      <button class="quality-button" type="button" data-quality="${value}">
        <span>${quality.emoji}</span>
        ${quality.label}
      </button>
    `)
    .join("");

  els.editQualityGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-quality]");
    if (!button) return;

    const wasSelected = button.classList.contains("is-selected");
    els.editQualityGrid.querySelectorAll(".quality-button").forEach((qualityButton) => {
      qualityButton.classList.remove("is-selected");
    });
    if (!wasSelected) button.classList.add("is-selected");
  });
}

// Opens the "fix a past entry" sheet for any entry the dashboard can point
// at (heatmap day detail, last 7 nights) so mistakes and old imported data
// aren't stuck wrong forever.
function openEditEntry(entry) {
  editingEntry = entry;
  resetDeleteArm();

  els.editEntryTitle.textContent = entry.entryType === "nap" ? "Edit nap" : "Edit sleep";
  els.editEntryDate.value = entry.date || "";
  els.editEntryStart.value = normalizeTimeInputValue(entry.sleepStart);
  els.editEntryWake.value = normalizeTimeInputValue(entry.wakeTime);
  els.editEntryNote.value = entry.notes || "";
  els.editEntryStatus.textContent = "";

  els.editQualityGrid.querySelectorAll(".quality-button").forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.quality === entry.quality);
  });

  els.editEntryOverlay.classList.remove("hidden");
}

function closeEditEntry() {
  els.editEntryOverlay.classList.add("hidden");
  editingEntry = null;
  resetDeleteArm();
}

function normalizeTimeInputValue(value) {
  const match = String(value || "").match(/^(\d{1,2}):(\d{2})/);
  if (!match) return "";
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function getEditSelectedQuality() {
  return els.editQualityGrid.querySelector(".quality-button.is-selected")?.dataset.quality || "";
}

async function saveEditedEntry() {
  if (!editingEntry) return;

  const date = els.editEntryDate.value;
  const startTime = els.editEntryStart.value;
  const wakeTime = els.editEntryWake.value;

  if (!date || !startTime || !wakeTime) {
    els.editEntryStatus.textContent = "Fill in the date, start, and wake time.";
    return;
  }

  const start = new Date(`${date}T${startTime}`);
  let wake = new Date(`${date}T${wakeTime}`);
  if (wake <= start) wake.setDate(wake.getDate() + 1);
  const durationMinutes = Math.max(0, Math.round((wake - start) / 60000));

  const payload = {
    action: "updateSleepEntry",
    ...getAuthPayload(),
    entryId: editingEntry.entryId,
    entryType: editingEntry.entryType,
    date,
    sleepStart: startTime,
    wakeTime,
    durationMinutes,
    durationText: formatDuration(durationMinutes),
    quality: getEditSelectedQuality(),
    notes: els.editEntryNote.value.trim()
  };

  els.editEntryStatus.textContent = "Saving...";
  setEditButtonsDisabled(true);

  try {
    await sendJsonRequest(payload);
    closeEditEntry();
    fetchDashboard();
  } catch (error) {
    els.editEntryStatus.textContent = `Couldn't save: ${error.message}`;
  } finally {
    setEditButtonsDisabled(false);
  }
}

function handleDeleteEditedEntry() {
  if (!editingEntry) return;

  if (!deleteArmed) {
    deleteArmed = true;
    els.editEntryDeleteButton.textContent = "Tap again to confirm delete";
    deleteArmTimer = window.setTimeout(resetDeleteArm, 3500);
    return;
  }

  deleteEditedEntry();
}

async function deleteEditedEntry() {
  if (!editingEntry) return;

  const payload = {
    action: "deleteSleepEntry",
    ...getAuthPayload(),
    entryId: editingEntry.entryId
  };

  els.editEntryStatus.textContent = "Deleting...";
  setEditButtonsDisabled(true);

  try {
    await sendJsonRequest(payload);
    closeEditEntry();
    fetchDashboard();
  } catch (error) {
    els.editEntryStatus.textContent = `Couldn't delete: ${error.message}`;
    resetDeleteArm();
  } finally {
    setEditButtonsDisabled(false);
  }
}

function resetDeleteArm() {
  deleteArmed = false;
  window.clearTimeout(deleteArmTimer);
  els.editEntryDeleteButton.textContent = "Delete entry";
}

function setEditButtonsDisabled(isDisabled) {
  els.editEntrySaveButton.disabled = isDisabled;
  els.editEntryDeleteButton.disabled = isDisabled;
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
  els.currentTime.textContent = formatTime(now, { withSeconds: isTvaTheme() });
  renderIdleActions(now);
  renderPredictions(now);
  updateActiveDuration();
}

function renderIdleActions(now = new Date()) {
  const unlocked = isSleepUnlocked(now);
  els.sleepWindowPanel.classList.toggle("hidden", !unlocked);
  els.napPanel.classList.toggle("hidden", unlocked);
}

function renderState() {
  const session = getSession();
  els.confirmationCard.classList.add("hidden");
  els.wakeRoutineCard.classList.add("hidden");

  if (session) {
    showActive(session);
    return;
  }

  els.stateTitle.textContent = stateTitle("ready");
  showOnly(els.idleView);
  renderIdleActions();
  clearInterval(activeTimer);
}

function startSleep() {
  renderNightRoutine();
}

function startNap() {
  const startTime = new Date().toISOString();
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    startTime,
    entryType: "nap"
  }));
  renderState();
}

function renderNightRoutine() {
  pendingNightRoutine = {
    prompt: pickRandom(reflectionPrompts),
    stretch: pickRandom(nightStretches)
  };
  els.reflectionPrompt.textContent = pendingNightRoutine.prompt;
  els.nightStretchText.textContent = pendingNightRoutine.stretch;
  els.reflectionInput.value = "";
  els.nightStretchCheck.checked = false;
  els.phoneAwayCheck.checked = false;
  els.nightRoutineStatus.textContent = "";
  els.stateTitle.textContent = isTvaTheme() ? "Pre-sleep protocol" : "Night routine";
  els.startSleepButton.classList.remove("pulse-ready");
  showOnly(els.nightRoutineView);
  window.setTimeout(() => els.reflectionInput.focus(), 120);
}

function completeNightRoutine() {
  const reflection = els.reflectionInput.value.trim();

  if (reflection.length < 3) {
    els.nightRoutineStatus.textContent = "Write one small sentence first.";
    els.reflectionInput.focus();
    return;
  }

  if (!els.nightStretchCheck.checked) {
    els.nightRoutineStatus.textContent = "Do the stretch, then tick it off.";
    return;
  }

  if (!els.phoneAwayCheck.checked) {
    els.nightRoutineStatus.textContent = "Put the phone away from bed, then tick it off.";
    return;
  }

  const startTime = new Date().toISOString();
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    startTime,
    entryType: "sleep",
    nightReflection: reflection,
    reflectionPrompt: pendingNightRoutine?.prompt || ""
  }));
  pendingNightRoutine = null;
  renderState();
}

function showActive(session) {
  const isNap = session.entryType === "nap";
  els.stateTitle.textContent = isNap ? stateTitle("napActive") : stateTitle("active");
  els.startedAt.textContent = formatTime(new Date(session.startTime));
  els.endSleepButton.textContent = isNap ? "End nap" : "End sleep";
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
  pendingSleep = {
    start,
    wake,
    entryType: session.entryType || "sleep",
    nightReflection: session.nightReflection || "",
    reflectionPrompt: session.reflectionPrompt || ""
  };
  setCorrectionInputs(start, wake);
  updateEndedDuration();

  els.stateTitle.textContent = pendingSleep.entryType === "nap" ? stateTitle("napComplete") : stateTitle("complete");
  els.resultVerb.textContent = pendingSleep.entryType === "nap" ? "napped" : "slept";
  els.saveStatus.textContent = "";
  applyStaleSaveState(isStaleSession(pendingSleep.entryType, start, wake));
  showOnly(els.qualityView);
}

function isStaleSession(entryType, start, end) {
  const minutes = (end - start) / 60000;
  const threshold = entryType === "nap" ? STALE_NAP_MINUTES : STALE_SLEEP_MINUTES;
  return minutes >= threshold;
}

function applyStaleSaveState(isStale) {
  els.staleSaveHint.classList.toggle("hidden", !isStale);
  els.correctionPanel.open = isStale;

  if (isStale) {
    window.setTimeout(() => {
      els.wakeCorrection.focus();
      els.wakeCorrection.select?.();
    }, 120);
  }
}

function handleWakeAdjustClick(event) {
  const button = event.target.closest(".chip-button");
  if (!button || !pendingSleep) return;

  if (button.dataset.adjustReset) {
    els.wakeCorrection.value = toDateTimeLocalValue(new Date());
    updateEndedDuration();
    return;
  }

  const deltaMinutes = Number(button.dataset.adjustMinutes);
  if (!Number.isFinite(deltaMinutes)) return;

  const start = readDateTimeInput(els.startCorrection.value) || pendingSleep.start;
  const current = readDateTimeInput(els.wakeCorrection.value) || pendingSleep.wake;
  const adjusted = new Date(current.getTime() + deltaMinutes * 60000);
  const floor = new Date(start.getTime() + 60000);

  els.wakeCorrection.value = toDateTimeLocalValue(adjusted < floor ? floor : adjusted);
  updateEndedDuration();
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

  pendingSleep = { start, wake, entryType: "sleep", isManual: true };
  setCorrectionInputs(start, wake);
  updateEndedDuration();
  els.stateTitle.textContent = stateTitle("manual");
  els.resultVerb.textContent = "slept";
  els.saveStatus.textContent = "";
  applyStaleSaveState(false);
  showOnly(els.qualityView);
}

function reviewManualNap() {
  const start = readTodayTimeInput(els.manualNapStart.value);
  const wake = readTodayTimeInput(els.manualNapWake.value);

  if (!start || !wake || wake <= start) {
    els.manualNapReviewButton.textContent = "Check the times";
    window.setTimeout(() => {
      els.manualNapReviewButton.textContent = "Continue";
    }, 1600);
    return;
  }

  pendingSleep = { start, wake, entryType: "nap", isManual: true };
  setCorrectionInputs(start, wake);
  updateEndedDuration();
  els.stateTitle.textContent = stateTitle("napComplete");
  els.resultVerb.textContent = "napped";
  els.saveStatus.textContent = "";
  applyStaleSaveState(false);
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
  const auth = getAuthPayload();
  const start = readDateTimeInput(els.startCorrection.value) || pendingSleep.start;
  const wake = readDateTimeInput(els.wakeCorrection.value) || pendingSleep.wake;
  const durationMinutes = Math.max(0, Math.round((wake - start) / 60000));

  const entry = {
    action: "addSleepEntry",
    ...auth,
    entryType: pendingSleep.entryType || "sleep",
    date: pendingSleep.entryType === "nap" ? formatDateForSheet(start) : getSleepLogDate(start),
    sleepStart: formatTime(start),
    wakeTime: formatTime(wake),
    durationMinutes,
    durationText: formatDuration(durationMinutes),
    quality,
    notes: buildNotesValue(),
    reflectionPrompt: pendingSleep.entryType === "nap" ? "" : pendingSleep.reflectionPrompt || "",
    reflection: pendingSleep.entryType === "nap" ? "" : pendingSleep.nightReflection || "",
    createdAt: wake.toISOString()
  };

  setSaving(true);
  els.saveStatus.textContent = "Saving...";
  const savedEntryType = pendingSleep.entryType || "sleep";

  try {
    await sendJsonRequest(entry);
    finishSleepEntrySave(savedEntryType);
  } catch (error) {
    if (isNetworkError(error)) {
      enqueuePendingEntry(entry);
      finishSleepEntrySave(savedEntryType);
    } else {
      els.saveStatus.textContent = `Saving failed: ${error.message}. Your sleep session is still stored, so you can try again.`;
    }
  } finally {
    setSaving(false);
  }
}

function finishSleepEntrySave(savedEntryType) {
  localStorage.removeItem(SESSION_KEY);
  pendingSleep = null;
  clearSelectedTags();
  els.confirmationCard.classList.remove("hidden");
  els.saveStatus.textContent = "";

  if (savedEntryType !== "nap" && isMorningRoutineEnabled()) {
    renderWakeRoutine();
    hideSleepViews();
    els.stateTitle.textContent = stateTitle("routine");
  } else {
    showOnly(els.idleView);
    els.stateTitle.textContent = stateTitle("ready");
    renderIdleActions();
  }

  fetchDashboard();
}

function isNetworkError(error) {
  return !navigator.onLine || error?.name === "TypeError";
}

function getPendingEntries() {
  try {
    const raw = localStorage.getItem(PENDING_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setPendingEntries(entries) {
  if (entries.length) {
    localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(entries));
  } else {
    localStorage.removeItem(PENDING_QUEUE_KEY);
  }
  updateOfflineBanner();
}

function enqueuePendingEntry(entry) {
  setPendingEntries([...getPendingEntries(), entry]);
}

let isFlushingQueue = false;

async function flushPendingEntries() {
  if (isFlushingQueue || !navigator.onLine) return;
  const pending = getPendingEntries();
  if (!pending.length) return;

  isFlushingQueue = true;
  const stillPending = [];

  for (const entry of pending) {
    try {
      await sendJsonRequest(entry);
    } catch (error) {
      if (isNetworkError(error)) {
        stillPending.push(entry);
      }
      // A non-network failure (e.g. rejected by the server) drops the entry
      // rather than retrying forever with the same bad payload.
    }
  }

  isFlushingQueue = false;
  setPendingEntries(stillPending);

  if (stillPending.length < pending.length) {
    fetchDashboard();
  }
}

function updateOfflineBanner() {
  const pendingCount = getPendingEntries().length;

  if (!navigator.onLine) {
    els.offlineBannerText.textContent = pendingCount
      ? `You're offline. ${pendingCount} ${pendingCount === 1 ? "entry" : "entries"} will sync when you're back.`
      : "You're offline. Changes will save once you're back online.";
    els.offlineBanner.dataset.state = "offline";
    els.offlineBanner.classList.remove("hidden");
    return;
  }

  if (pendingCount) {
    els.offlineBannerText.textContent = `Syncing ${pendingCount} saved ${pendingCount === 1 ? "entry" : "entries"}...`;
    els.offlineBanner.dataset.state = "pending";
    els.offlineBanner.classList.remove("hidden");
    return;
  }

  els.offlineBanner.classList.add("hidden");
}

function renderWakeRoutine() {
  const selected = [...requiredWakeTasks, ...shuffle([...wakeExercises]).slice(0, 2)];
  els.wakeRoutineList.innerHTML = selected
    .map((task, index) => `
      <label class="wake-task">
        <input type="checkbox" data-task-index="${index}">
        <span>${escapeHtml(task)}</span>
      </label>
    `)
    .join("");
  els.wakeRoutineStatus.textContent = "Tick each one, then leave the phone here.";
  els.wakeRoutineCard.classList.remove("is-complete");
  els.wakeRoutineCard.classList.remove("hidden");
}

function hideWakeRoutine() {
  els.wakeRoutineCard.classList.add("hidden");
  els.wakeRoutineCard.classList.remove("is-complete");
  renderState();
}

function handleWakeRoutineCheck() {
  const checkboxes = [...els.wakeRoutineList.querySelectorAll("input[type='checkbox']")];
  const completed = checkboxes.filter((checkbox) => checkbox.checked).length;

  els.wakeRoutineStatus.textContent = `${completed}/${checkboxes.length} done`;

  if (checkboxes.length && completed === checkboxes.length) {
    els.wakeRoutineCard.classList.add("is-complete");
    els.wakeRoutineStatus.textContent = "Done. Phone down.";
    window.setTimeout(hideWakeRoutine, 1100);
  }
}

function hideSleepViews() {
  [els.idleView, els.nightRoutineView, els.activeView, els.qualityView].forEach((view) => view.classList.add("hidden"));
}

async function fetchDashboard() {
  if (!authSession) return;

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
    // POST, not GET: keeps the PIN out of the URL (and out of server/proxy
    // access logs) the same way saving an entry already does.
    const result = await sendJsonRequest({
      action: "getSleepEntries",
      profile: authSession.profile,
      pin: authSession.pin
    });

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
  const normalizedEntries = entries
    .map(normalizeEntry)
    .filter(Boolean);
  const sorted = normalizedEntries
    .filter((entry) => entry.entryType !== "nap")
    .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
  const sortedNaps = normalizedEntries
    .filter((entry) => entry.entryType === "nap")
    .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
  const todayNaps = napsForDate(sortedNaps, formatDateForSheet(new Date()));
  const entriesByDate = groupEntriesByDate(normalizedEntries);

  entriesById = new Map(
    normalizedEntries.filter((entry) => entry.entryId).map((entry) => [entry.entryId, entry])
  );

  els.dashboardContent.classList.remove("hidden");
  renderTodayNapSummary(todayNaps);
  renderNapStats(sortedNaps);
  renderReflectionHistory(sorted);
  renderGentleStreaks(sorted);

  if (!sorted.length) {
    els.lastDuration.textContent = "--";
    els.lastMeta.textContent = "No entries yet";
    els.averageDuration.textContent = "--";
    els.averageMeta.textContent = "Last 7 days";
    els.goalComparison.textContent = "--";
    renderWeekStats([], getGoalHours() * 60);
    renderTrendStats([], []);
    els.lastSevenList.innerHTML = "";
    els.reflectionList.innerHTML = '<p class="empty-note">No reflections yet.</p>';
    renderHeatmap([], getGoalHours() * 60, entriesByDate);
    els.insightText.textContent = "Add a sleep entry to see insights.";
    return;
  }

  const last = sorted[0];
  const recent = sorted.slice(0, 7);
  const previous = sorted.slice(7, 14);
  const averageMinutes = Math.round(recent.reduce((sum, entry) => sum + entry.durationMinutes, 0) / recent.length);
  const goalMinutes = getGoalHours() * 60;
  const goalDiff = last.durationMinutes - goalMinutes;
  const napTotal = totalDuration(todayNaps);
  const napSuffix = napTotal ? ` · ${formatDuration(napTotal)} nap today` : "";

  els.lastDuration.textContent = last.durationText;
  els.lastMeta.textContent = `${qualityDisplay(last.quality, "No rating")} · ${last.sleepStart} to ${last.wakeTime}${napSuffix}`;
  els.averageDuration.textContent = formatDuration(averageMinutes);
  els.averageMeta.textContent = `${recent.length} recent ${recent.length === 1 ? "entry" : "entries"}`;
  els.goalComparison.textContent = `${goalDiff >= 0 ? "+" : "-"}${formatDuration(Math.abs(goalDiff))}`;
  renderWeekStats(recent, goalMinutes);
  renderTrendStats(recent, previous);

  els.lastSevenList.innerHTML = recent.map((entry) => {
    const width = Math.min(100, Math.max(8, Math.round((entry.durationMinutes / goalMinutes) * 100)));
    return `
      <div class="day-row" data-entry-id="${escapeAttribute(entry.entryId)}" role="button" tabindex="0" aria-label="Edit ${escapeAttribute(shortDate(entry.date))} entry">
        <span class="day-name">${shortDate(entry.date)}</span>
        <span class="bar-track"><span class="bar-fill" style="--bar-width:${width}%"></span></span>
        <span class="day-value">${qualityEmoji(entry.quality)}${entry.durationText}</span>
      </div>
    `;
  }).join("");

  renderHeatmap(sorted, goalMinutes, entriesByDate);
  els.insightText.textContent = makeInsight(last, averageMinutes, goalMinutes);
}

function renderTodayNapSummary(naps) {
  const napTotal = totalDuration(naps);

  if (!napTotal) {
    els.todayNapDuration.textContent = "--";
    els.todayNapMeta.textContent = "No naps logged today";
    return;
  }

  els.todayNapDuration.textContent = formatDuration(napTotal);
  els.todayNapMeta.textContent = naps
    .map((nap) => `${nap.sleepStart} to ${nap.wakeTime}`)
    .join(" · ");
}

function renderNapStats(naps) {
  const since = new Date();
  since.setDate(since.getDate() - 6);
  const startKey = formatDateForSheet(startOfDay(since));
  const weekNaps = naps.filter((nap) => nap.date >= startKey);
  const totalMinutes = totalDuration(weekNaps);

  els.weeklyNapTotal.textContent = totalMinutes ? formatDuration(totalMinutes) : "--";
  els.weeklyNapMeta.textContent = weekNaps.length
    ? `${weekNaps.length} ${weekNaps.length === 1 ? "nap" : "naps"} · Avg ${formatDuration(Math.round(totalMinutes / weekNaps.length))}`
    : "No naps this week";
}

function renderReflectionHistory(entries) {
  const reflections = entries
    .filter((entry) => entry.reflection)
    .slice(0, 5);

  if (!reflections.length) {
    els.reflectionList.innerHTML = '<p class="empty-note">No reflections yet.</p>';
    return;
  }

  els.reflectionList.innerHTML = reflections.map((entry) => `
    <article class="reflection-card">
      <span>${escapeHtml(shortDisplayDate(entry.date))}</span>
      <strong>${escapeHtml(entry.reflectionPrompt || "Reflection")}</strong>
      <p>${escapeHtml(entry.reflection)}</p>
    </article>
  `).join("");
}

function renderGentleStreaks(entries) {
  const loggedDates = new Set(entries.map((entry) => entry.date).filter(Boolean));
  const reflectionDates = new Set(entries
    .filter((entry) => entry.reflection)
    .map((entry) => entry.date)
    .filter(Boolean));
  const sleepStreak = countDateStreak(loggedDates);
  const reflectionStreak = countDateStreak(reflectionDates);
  const thisWeekLogged = countDatesSince(loggedDates, 6);
  const thisWeekReflections = countDatesSince(reflectionDates, 6);

  els.sleepStreak.textContent = `${sleepStreak} ${sleepStreak === 1 ? "day" : "days"}`;
  els.sleepStreakMeta.textContent = `${thisWeekLogged}/7 logged this week`;
  els.reflectionStreak.textContent = `${reflectionStreak} ${reflectionStreak === 1 ? "day" : "days"}`;
  els.reflectionStreakMeta.textContent = `${thisWeekReflections}/7 reflections this week`;
}

function napsForDate(naps, dateKey) {
  return naps.filter((nap) => nap.date === dateKey);
}

function totalDuration(entries) {
  return entries.reduce((sum, entry) => sum + entry.durationMinutes, 0);
}

function groupEntriesByDate(entries) {
  const grouped = new Map();

  entries.forEach((entry) => {
    const dayEntries = grouped.get(entry.date) || [];
    dayEntries.push(entry);
    grouped.set(entry.date, dayEntries);
  });

  return grouped;
}

function countDateStreak(dateKeys) {
  let streak = 0;
  const cursor = startOfDay(new Date());

  if (!dateKeys.has(formatDateForSheet(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (dateKeys.has(formatDateForSheet(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function countDatesSince(dateKeys, daysBack) {
  const cursor = startOfDay(new Date());
  const dates = new Set();

  for (let offset = 0; offset <= daysBack; offset += 1) {
    dates.add(formatDateForSheet(cursor));
    cursor.setDate(cursor.getDate() - 1);
  }

  return [...dateKeys].filter((dateKey) => dates.has(dateKey)).length;
}

function renderHeatmap(entries, goalMinutes, allEntriesByDate = new Map()) {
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
    months.push(renderCalendarMonth(monthCursor, today, entriesByDate, goalMinutes, allEntriesByDate));
    monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1);
  }

  els.sleepHeatmap.innerHTML = months.reverse().join("");
  els.heatmapRange.textContent = `${shortMonth(firstMonth)} ${firstMonth.getFullYear()} - ${shortMonth(today)} ${today.getFullYear()}`;
  els.heatmapDetail.textContent = isTvaTheme()
    ? "Select a timeline point to inspect the report."
    : "Tap a day to see the date.";
}

function renderCalendarMonth(monthDate, today, entriesByDate, goalMinutes, allEntriesByDate = new Map()) {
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
    const allDayEntries = allEntriesByDate.get(dateKey) || dayEntries;
    const entry = latestEntry(dayEntries);
    const isFuture = cellDate > today;
    const isToday = formatDateForSheet(cellDate) === formatDateForSheet(today);
    const level = entry && !isFuture ? heatmapLevel(entry.durationMinutes, goalMinutes) : 0;
    const detail = makeDayDetailHtml(cellDate, allDayEntries);
    const label = makeDayAriaLabel(cellDate, allDayEntries);

    cells.push(`
      <button
        class="heatmap-cell level-${level}${allDayEntries.length > 1 ? " has-multiple" : ""}${isFuture ? " is-future" : ""}${isToday ? " is-today" : ""}"
        type="button"
        data-detail="${escapeAttribute(detail)}"
        aria-label="${escapeAttribute(label)}"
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
  els.heatmapDetail.innerHTML = cell.dataset.detail;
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

function makeDayDetailHtml(date, entries) {
  if (!entries.length) {
    return `
      <article class="day-detail-card">
        <span>${escapeHtml(longDate(date))}</span>
        <strong>No entry</strong>
        <p>No sleep or nap logged for this day.</p>
      </article>
    `;
  }

  const sleeps = entries.filter((entry) => entry.entryType !== "nap");
  const naps = entries.filter((entry) => entry.entryType === "nap");
  const reflection = sleeps.find((entry) => entry.reflection);
  const notes = entries.map((entry) => entry.notes).filter(Boolean);

  const sleepRows = sleeps.length
    ? sleeps.map(makeDetailEntryRowHtml).join("")
    : "<p>No night sleep</p>";
  const napRows = naps.length
    ? naps.map(makeDetailEntryRowHtml).join("")
    : "<p>No naps</p>";

  return `
    <article class="day-detail-card">
      <span>${escapeHtml(longDate(date))}</span>
      <strong>Sleep</strong>
      ${sleepRows}
      <strong>Naps</strong>
      ${napRows}
      ${reflection ? `<p><b>${escapeHtml(reflection.reflectionPrompt || "Reflection")}</b> ${escapeHtml(reflection.reflection)}</p>` : ""}
      ${notes.length ? `<p><b>Notes:</b> ${escapeHtml(notes.join(" | "))}</p>` : ""}
    </article>
  `;
}

function makeDetailEntryRowHtml(entry) {
  const quality = entry.quality ? ` · ${qualityDisplay(entry.quality)}` : "";
  const editButton = entry.entryId
    ? `<button class="edit-entry-button" type="button" data-entry-id="${escapeAttribute(entry.entryId)}">Edit</button>`
    : "";

  return `
    <p class="detail-entry-row">
      <span>${escapeHtml(entry.durationText)} · ${escapeHtml(entry.sleepStart)}-${escapeHtml(entry.wakeTime)}${escapeHtml(quality)}</span>
      ${editButton}
    </p>
  `;
}

function makeDayAriaLabel(date, entries) {
  if (!entries.length) return `${longDate(date)} - no entry`;
  const sleep = entries.find((entry) => entry.entryType !== "nap");
  const naps = entries.filter((entry) => entry.entryType === "nap");
  const parts = [];
  if (sleep) parts.push(`sleep ${sleep.durationText}`);
  if (naps.length) parts.push(`naps ${formatDuration(totalDuration(naps))}`);
  return `${longDate(date)} - ${parts.join(", ")}`;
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

function renderTrendStats(currentEntries, previousEntries) {
  if (!currentEntries.length) {
    els.regularityScore.textContent = "--";
    els.regularityMeta.textContent = "No entries yet";
    els.sleepTrend.textContent = "--";
    els.bedtimeTrend.textContent = "--";
    els.wakeTrend.textContent = "--";
    return;
  }

  const currentSleepAverage = average(currentEntries.map((entry) => entry.durationMinutes));
  const currentBedtimeAverage = average(currentEntries.map((entry) => sleepTimeToMinutes(entry.sleepStart)));
  const currentWakeAverage = average(currentEntries.map((entry) => clockTimeToMinutes(entry.wakeTime)));
  const bedtimeSpread = range(currentEntries.map((entry) => sleepTimeToMinutes(entry.sleepStart)));
  const wakeSpread = range(currentEntries.map((entry) => clockTimeToMinutes(entry.wakeTime)));
  const worstSpread = Math.max(bedtimeSpread, wakeSpread);

  els.regularityScore.textContent = regularityLabel(worstSpread);
  els.regularityMeta.textContent = `Bed ${formatCompactDuration(bedtimeSpread)} · Wake ${formatCompactDuration(wakeSpread)}`;

  if (!previousEntries.length) {
    els.sleepTrend.textContent = "Need history";
    els.bedtimeTrend.textContent = "Need history";
    els.wakeTrend.textContent = "Need history";
    return;
  }

  const previousSleepAverage = average(previousEntries.map((entry) => entry.durationMinutes));
  const previousBedtimeAverage = average(previousEntries.map((entry) => sleepTimeToMinutes(entry.sleepStart)));
  const previousWakeAverage = average(previousEntries.map((entry) => clockTimeToMinutes(entry.wakeTime)));

  els.sleepTrend.textContent = durationTrend(currentSleepAverage - previousSleepAverage);
  els.bedtimeTrend.textContent = timeTrend(currentBedtimeAverage - previousBedtimeAverage);
  els.wakeTrend.textContent = timeTrend(currentWakeAverage - previousWakeAverage);
}

function regularityLabel(spreadMinutes) {
  if (spreadMinutes <= 45) return "Stable";
  if (spreadMinutes <= 90) return "Variable";
  return "Chaotic";
}

function durationTrend(deltaMinutes) {
  const rounded = Math.round(deltaMinutes);
  if (Math.abs(rounded) < 5) return "→ same";
  return `${rounded > 0 ? "↑" : "↓"} ${formatCompactDuration(Math.abs(rounded))}`;
}

function timeTrend(deltaMinutes) {
  const rounded = Math.round(deltaMinutes);
  if (Math.abs(rounded) < 5) return "→ same";
  return `${rounded > 0 ? "↑" : "↓"} ${formatCompactDuration(Math.abs(rounded))} ${rounded > 0 ? "later" : "earlier"}`;
}

function heatmapLevel(minutes, goalMinutes) {
  if (!minutes) return 0;
  if (minutes < 300) return 1;
  if (minutes < 420) return 2;
  if (minutes < goalMinutes) return 3;
  return 4;
}

function renderPredictions(now) {
  const wakeTimes = ["08:00"];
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
  els.staleActiveHint.classList.toggle("hidden", !isStaleSession(session.entryType || "sleep", start, new Date()));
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
  [els.idleView, els.nightRoutineView, els.activeView, els.qualityView].forEach((view) => view.classList.add("hidden"));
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

function loadMorningRoutineSetting() {
  els.morningRoutineToggle.checked = isMorningRoutineEnabled();
}

function saveMorningRoutineSetting() {
  localStorage.setItem(MORNING_ROUTINE_KEY, els.morningRoutineToggle.checked ? "true" : "false");
}

function isMorningRoutineEnabled() {
  return localStorage.getItem(MORNING_ROUTINE_KEY) !== "false";
}

function loadTheme() {
  const storedTheme = localStorage.getItem(THEME_KEY);
  const theme = normalizeTheme(storedTheme);
  if (storedTheme && storedTheme !== theme) {
    localStorage.setItem(THEME_KEY, theme);
  }
  applyTheme(theme);
}

function handleThemeClick(event) {
  const button = event.target.closest("[data-theme]");
  if (!button) return;

  const theme = normalizeTheme(button.dataset.theme);
  localStorage.setItem(THEME_KEY, theme);
  applyTheme(theme);
}

function applyTheme(theme) {
  const normalizedTheme = normalizeTheme(theme);
  document.body.classList.remove(
    "theme-retro",
    "theme-tva",
    "theme-moonlight",
    "theme-sunrise",
    "theme-pastel",
    "theme-neon"
  );

  if (normalizedTheme !== "classic") {
    document.body.classList.add(`theme-${normalizedTheme}`);
  }

  els.themeToggle.querySelectorAll("[data-theme]").forEach((button) => {
    const isActive = normalizeTheme(button.dataset.theme) === normalizedTheme;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  updateThemeText(normalizedTheme);
  tickClock();
}

function normalizeTheme(theme) {
  if (theme === "retro") return "tva";
  return THEMES.includes(theme) ? theme : "classic";
}

function updateThemeText(theme) {
  const isTva = theme === "tva";
  els.heroEyebrow.textContent = isTva ? "Temporal status" : "Tonight";
  els.dashboardEyebrow.textContent = isTva ? "Archive" : "Dashboard";
  els.heatmapLabel.textContent = isTva ? "Timeline archive" : "Calendar";
  els.heatmapTitle.textContent = isTva ? "Timeline monitor" : "Sleep months";
  els.wakeRoutineLabel.textContent = isTva ? "Reset sequence" : "Morning reset";
  els.confirmationTitle.textContent = isTva ? "Filed to archive" : "Saved to your sleep log";
  els.confirmationText.textContent = isTva ? "Timeline updated." : "Your dashboard has been updated.";
  renderState();
}

function stateTitle(state) {
  if (!isTvaTheme()) {
    return {
      ready: "Ready to sleep?",
      active: "Sleep in progress",
      complete: "Sleep complete",
      napActive: "Nap in progress",
      napComplete: "Nap complete",
      manual: "Manual sleep",
      routine: "Start clean"
    }[state];
  }

  return {
    ready: "Sleep protocol armed",
    active: "Timeline recording",
    complete: "Protocol logged",
    napActive: "Short rest recording",
    napComplete: "Rest logged",
    manual: "Manual report",
    routine: "Reset sequence"
  }[state];
}

function isSleepUnlocked(date = new Date()) {
  const hour = date.getHours();
  return hour >= SLEEP_UNLOCK_HOUR || hour < 4;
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
    entryId: entry.entryId || entry["Entry ID"] || "",
    date: entry.date || entry.Date || "",
    entryType: (entry.entryType || entry["Entry Type"] || "sleep").toLowerCase(),
    sleepStart: entry.sleepStart || entry["Sleep Start"] || "--",
    wakeTime: entry.wakeTime || entry["Wake Time"] || "--",
    durationMinutes,
    durationText: entry.durationText || entry["Duration Text"] || formatDuration(durationMinutes),
    quality: entry.quality || entry.Quality || "",
    notes: entry.notes || entry.Notes || "",
    reflectionPrompt: entry.reflectionPrompt || entry["Reflection Prompt"] || "",
    reflection: entry.reflection || entry.Reflection || "",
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

function formatTime(date, options = {}) {
  return new Intl.DateTimeFormat([], {
    hour: "2-digit",
    minute: "2-digit",
    second: options.withSeconds ? "2-digit" : undefined,
    hourCycle: "h23"
  }).format(date);
}

function isTvaTheme() {
  return document.body.classList.contains("theme-tva");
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

function readTodayTimeInput(value) {
  const match = String(value || "").match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;

  const date = new Date();
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}

function buildNotesValue() {
  const note = els.noteInput.value.trim();
  const tags = getSelectedTags();
  const noteParts = [];

  if (tags.length) {
    noteParts.push(`tags: ${tags.join(", ")}`);
  }

  if (note) {
    noteParts.push(note);
  }

  return noteParts.join(" | ");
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

function shuffle(items) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[randomIndex]] = [items[randomIndex], items[index]];
  }
  return items;
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function shortDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "--";
  return new Intl.DateTimeFormat([], { weekday: "short" }).format(date);
}

function shortDisplayDate(value) {
  const date = parseDateKey(value) || new Date(value);
  if (Number.isNaN(date.getTime())) return value || "--";
  return new Intl.DateTimeFormat([], { month: "short", day: "numeric" }).format(date);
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
