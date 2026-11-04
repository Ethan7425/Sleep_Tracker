import { getAuth, ping } from "./api.js";
import { PREFS_API_VERSION, THEMES } from "./config.js";
import {
  getGoalHours,
  getRoutines,
  getTheme,
  getWakeTime,
  isDimEnabled,
  setDimEnabled,
  setGoalHours,
  setTheme,
  setWakeTime,
  syncPrefs
} from "./prefs.js";
import { openRoutineEditor } from "./routine-editor.js";
import { $, $$, escapeHtml, setupSheet, toast } from "./ui.js";

const els = {
  sheet: $("#settingsSheet"),
  open: $("#settingsButton"),
  profile: $("#settingsProfile"),
  logout: $("#logoutButton"),
  goal: $("#goalInput"),
  wakeTime: $("#wakeTimeInput"),
  routinesSummary: $("#routinesSummary"),
  editRoutines: $("#editRoutinesButton"),
  themeGrid: $("#themeGrid"),
  dim: $("#dimToggle"),
  backendStatus: $("#backendStatus")
};

let sheet = null;

export function initSettings({ onLogout }) {
  sheet = setupSheet(els.sheet);

  els.themeGrid.innerHTML = THEMES
    .map((theme) => `
      <button class="theme-swatch" type="button" data-theme-id="${theme.id}" aria-pressed="false">
        <span class="swatch" data-swatch="${theme.id}" aria-hidden="true"></span>
        <span>${escapeHtml(theme.label)}</span>
        <small>${escapeHtml(theme.note)}</small>
      </button>
    `)
    .join("");

  els.open.addEventListener("click", open);
  els.logout.addEventListener("click", () => {
    sheet.close();
    onLogout();
  });
  els.editRoutines.addEventListener("click", () => {
    sheet.close();
    openRoutineEditor();
  });

  els.goal.addEventListener("change", () => {
    const hours = Number(els.goal.value);
    if (!Number.isFinite(hours) || hours < 4 || hours > 12) {
      els.goal.value = getGoalHours();
      toast("Pick a goal between 4 and 12 hours.", { type: "error" });
      return;
    }
    setGoalHours(hours);
  });

  els.wakeTime.addEventListener("change", () => {
    if (!els.wakeTime.value) {
      els.wakeTime.value = getWakeTime();
      return;
    }
    setWakeTime(els.wakeTime.value);
  });

  els.dim.addEventListener("change", () => setDimEnabled(els.dim.checked));

  els.themeGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-theme-id]");
    if (!button) return;
    setTheme(button.dataset.themeId);
    renderThemeButtons();
  });
}

function open() {
  const { night, morning } = getRoutines();
  els.profile.textContent = getAuth()?.profile || "--";
  els.goal.value = getGoalHours();
  els.wakeTime.value = getWakeTime();
  els.dim.checked = isDimEnabled();
  els.routinesSummary.textContent = [
    night.enabled ? `${night.prompts.length} questions, ${night.minWords}+ words` : "Night routine off",
    morning.enabled ? `${morning.tasks.length + morning.exerciseCount} morning tasks` : "morning routine off"
  ].join(" · ");
  renderThemeButtons();
  sheet.open();
  checkBackend();
}

function renderThemeButtons() {
  const current = getTheme();
  $$("[data-theme-id]", els.themeGrid).forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.themeId === current));
  });
}

async function checkBackend() {
  els.backendStatus.textContent = "Backend: checking…";
  try {
    const { apiVersion } = await ping();
    if (apiVersion < PREFS_API_VERSION) {
      els.backendStatus.textContent = `Backend: connected · API v${apiVersion}. Redeploy backend/Code.gs (v${PREFS_API_VERSION}) to sync routines and settings.`;
      return;
    }
    const sync = await syncPrefs();
    els.backendStatus.textContent = `Backend: connected · API v${apiVersion} · settings ${sync === "synced" ? "synced" : "not synced yet"}`;
  } catch (error) {
    els.backendStatus.textContent = `Backend: ${error.message}`;
  }
}
