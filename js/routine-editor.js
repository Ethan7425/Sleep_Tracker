import { DEFAULT_ROUTINES, linesToList, normalizeRoutines } from "./lib/routines.js";
import { flushPrefs, getRoutines, setRoutines } from "./prefs.js";
import { $, $$, confirmButton, setupSheet, show, toast, withBusy } from "./ui.js";

// Settings → Routines: edit the night/morning routines and journal
// questions as plain one-per-line lists.

const els = {
  sheet: $("#routinesSheet"),
  form: $("#routinesForm"),
  status: $("#routinesStatus"),
  save: $("#routinesSaveButton"),
  reset: $("#routinesResetButton")
};

const LIST_FIELDS = {
  prompts: ["night", "prompts"],
  stretches: ["night", "stretches"],
  checklist: ["night", "checklist"],
  tasks: ["morning", "tasks"],
  exercises: ["morning", "exercises"]
};

let sheet = null;

export function initRoutineEditor() {
  sheet = setupSheet(els.sheet);
  els.form.addEventListener("submit", (event) => {
    event.preventDefault();
    save();
  });
  els.form.addEventListener("input", updateCounts);
  confirmButton(els.reset, {
    confirmLabel: "Tap again to reset everything",
    onConfirm: () => {
      fill(normalizeRoutines(DEFAULT_ROUTINES));
      toast("Defaults restored. Tap Save to keep them.");
    }
  });
}

export function openRoutineEditor() {
  fill(getRoutines());
  show(els.status, false);
  sheet.open();
}

function field(name) {
  return els.form.elements.namedItem(name);
}

function fill(routines) {
  field("nightEnabled").checked = routines.night.enabled;
  field("mood").checked = routines.night.mood;
  field("reflection").checked = routines.night.reflection;
  field("minWords").value = routines.night.minWords;
  field("morningEnabled").checked = routines.morning.enabled;
  field("heading").value = routines.morning.heading;
  field("exerciseCount").value = routines.morning.exerciseCount;
  Object.entries(LIST_FIELDS).forEach(([name, [section, key]]) => {
    field(name).value = routines[section][key].join("\n");
  });
  updateCounts();
}

function read() {
  const routines = {
    night: {
      enabled: field("nightEnabled").checked,
      mood: field("mood").checked,
      reflection: field("reflection").checked,
      minWords: field("minWords").value
    },
    morning: {
      enabled: field("morningEnabled").checked,
      heading: field("heading").value,
      exerciseCount: field("exerciseCount").value
    }
  };
  Object.entries(LIST_FIELDS).forEach(([name, [section, key]]) => {
    routines[section][key] = linesToList(field(name).value);
  });
  return normalizeRoutines(routines);
}

function updateCounts() {
  $$("[data-count-for]", els.form).forEach((badge) => {
    const count = linesToList(field(badge.dataset.countFor).value).length;
    badge.textContent = `· ${count}`;
  });
}

async function save() {
  const routines = read();
  if (routines.night.reflection && !routines.night.prompts.length) {
    els.status.textContent = "Add at least one journal question, or turn the journal question off.";
    show(els.status);
    return;
  }

  setRoutines(routines);
  await withBusy(els.save, async () => {
    const state = await flushPrefs();
    sheet.close();
    if (state === "synced") toast("Routines saved", { type: "success" });
    else if (state === "local-only") toast("Saved on this phone. Redeploy the backend (v3) to sync routines.", { type: "info", duration: 6000 });
    else toast("Saved on this phone. It'll sync next time you're online.", { type: "info" });
  });
}
