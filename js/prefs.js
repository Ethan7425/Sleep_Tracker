import { fetchPrefs, savePrefs } from "./api.js";
import { DEFAULT_GOAL_HOURS, DEFAULT_THEME, DEFAULT_WAKE_TIME, DIM_END_HOUR, DIM_START_HOUR, THEMES } from "./config.js";
import { normalizeRoutines } from "./lib/routines.js";
import { KEYS, readJson, readString, writeJson, writeString } from "./storage.js";

// Settings that follow you (goal, wake time, routines) are kept as one
// object, cached locally and synced to the backend. The theme stays
// per device.

const listeners = new Set();
let prefs = load();
let pushTimer = null;
let syncState = "idle"; // idle | synced | local-only | error

function normalize(raw = {}) {
  const goal = Number(raw.goalHours);
  return {
    goalHours: Number.isFinite(goal) && goal >= 4 && goal <= 12 ? goal : DEFAULT_GOAL_HOURS,
    wakeTime: /^\d{2}:\d{2}$/.test(raw.wakeTime) ? raw.wakeTime : DEFAULT_WAKE_TIME,
    routines: normalizeRoutines(raw.routines),
    updatedAt: Number(raw.updatedAt) || 0
  };
}

// First run after the upgrade: pick up the separate keys v1/v2 used.
function load() {
  const stored = readJson(KEYS.prefs, null);
  if (stored) return normalize(stored);

  return normalize({
    goalHours: Number(readString(KEYS.goal)) || undefined,
    wakeTime: readString(KEYS.wakeTime),
    routines: { morning: { enabled: readString(KEYS.morningRoutine) !== "false" } }
  });
}

export function subscribePrefs(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function update(patch) {
  prefs = normalize({ ...prefs, ...patch, updatedAt: Date.now() });
  writeJson(KEYS.prefs, prefs);
  writeString(KEYS.prefsDirty, "true");
  listeners.forEach((listener) => listener(prefs));
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushPrefs, 600);
}

export const getGoalHours = () => prefs.goalHours;
export const getGoalMinutes = () => Math.round(prefs.goalHours * 60);
export const getWakeTime = () => prefs.wakeTime;
export const getRoutines = () => prefs.routines;
export const isMorningRoutineEnabled = () => prefs.routines.morning.enabled;
export const getSyncState = () => syncState;

export const setGoalHours = (goalHours) => update({ goalHours });
export const setWakeTime = (wakeTime) => update({ wakeTime });
export const setRoutines = (routines) => update({ routines });

export function setMorningRoutineEnabled(enabled) {
  update({ routines: { ...prefs.routines, morning: { ...prefs.routines.morning, enabled } } });
}

async function pushPrefs() {
  try {
    await savePrefs(prefs);
    writeString(KEYS.prefsDirty, "");
    syncState = "synced";
  } catch (error) {
    syncState = error.kind === "outdated" ? "local-only" : "error";
  }
  return syncState;
}

// On launch: unsynced local edits win; otherwise take the server's copy
// if it's newer. Never throws: settings simply stay local if it fails.
export async function syncPrefs() {
  if (readString(KEYS.prefsDirty) === "true") return pushPrefs();

  try {
    const { prefs: remote } = await fetchPrefs();
    if (remote && Number(remote.updatedAt) > prefs.updatedAt) {
      prefs = normalize(remote);
      writeJson(KEYS.prefs, prefs);
      listeners.forEach((listener) => listener(prefs));
    } else if (!remote) {
      await pushPrefs();
    }
    syncState = "synced";
  } catch (error) {
    syncState = error.kind === "outdated" ? "local-only" : "error";
  }
  return syncState;
}

// Saves now instead of after the debounce, and reports how it went.
export async function flushPrefs() {
  clearTimeout(pushTimer);
  return pushPrefs();
}

// ---------- Theme and night dim (per device) ----------

const LEGACY_THEMES = { pastel: "sakura", retro: "tva" };
const lightScheme = window.matchMedia?.("(prefers-color-scheme: light)");

export function getTheme() {
  const stored = readString(KEYS.theme);
  const mapped = LEGACY_THEMES[stored] || stored;
  return THEMES.some((theme) => theme.id === mapped) ? mapped : DEFAULT_THEME;
}

// "auto" resolves to Asa or Yoru from the phone's light/dark setting.
function resolveTheme(theme) {
  if (theme !== "auto") return theme;
  return lightScheme?.matches ? "asa" : "yoru";
}

export function setTheme(theme) {
  writeString(KEYS.theme, theme);
  applyTheme(theme);
}

export function applyTheme(theme = getTheme()) {
  document.documentElement.dataset.theme = resolveTheme(theme);
  const color = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color || "#0b1020");
}

lightScheme?.addEventListener?.("change", () => {
  if (getTheme() === "auto") applyTheme("auto");
});

export function isDimEnabled() {
  return readString(KEYS.dim) !== "off";
}

export function setDimEnabled(enabled) {
  writeString(KEYS.dim, enabled ? "auto" : "off");
  applyDim();
}

// Called every minute by the clock tick.
export function applyDim(now = new Date()) {
  const hour = now.getHours();
  const night = hour >= DIM_START_HOUR || hour < DIM_END_HOUR;
  document.documentElement.toggleAttribute("data-dim", isDimEnabled() && night);
}
