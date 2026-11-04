import { deleteEntry, getAuth, updateEntry } from "./api.js";
import { refreshEntries, removeLocalEntry, upsertLocalEntry } from "./entries-store.js";
import { QUALITIES, buildEntryPayload, buildNotes } from "./lib/entries.js";
import { dateKey, formatDuration, formatLongDate, minutesBetween, parseDateKey, parseDateTimeLocal, sleepLogDate, toDateTimeLocalValue } from "./lib/time.js";
import { $, $$, confirmButton, setupSheet, show, toast, withBusy } from "./ui.js";

// Sheet for fixing or deleting any past entry.

const els = {
  sheet: $("#editSheet"),
  form: $("#editForm"),
  title: $("#editTitle"),
  start: $("#editStartInput"),
  wake: $("#editWakeInput"),
  duration: $("#editDuration"),
  qualityGrid: $("#editQualityGrid"),
  note: $("#editNoteInput"),
  status: $("#editStatus"),
  save: $("#editSaveButton"),
  delete: $("#editDeleteButton")
};

let sheet = null;
let editing = null;
let resetDelete = () => {};

export function initEditor() {
  sheet = setupSheet(els.sheet);

  els.qualityGrid.innerHTML = Object.entries(QUALITIES)
    .map(([value, quality]) => `
      <button class="quality-button" type="button" data-quality="${value}" aria-pressed="false">
        <span class="quality-emoji" aria-hidden="true">${quality.emoji}</span>${quality.label}
      </button>
    `)
    .join("");

  // Tapping the selected quality again clears it.
  els.qualityGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-quality]");
    if (!button) return;
    const wasSelected = button.getAttribute("aria-pressed") === "true";
    $$("[data-quality]", els.qualityGrid).forEach((item) => item.setAttribute("aria-pressed", "false"));
    if (!wasSelected) button.setAttribute("aria-pressed", "true");
  });

  els.start.addEventListener("input", updateDuration);
  els.wake.addEventListener("input", updateDuration);
  els.form.addEventListener("submit", (event) => {
    event.preventDefault();
    save();
  });
  resetDelete = confirmButton(els.delete, { confirmLabel: "Tap again to delete", onConfirm: remove });
  els.sheet.addEventListener("close", () => {
    editing = null;
    resetDelete();
  });
}

export function openEditor(entry) {
  editing = entry;
  els.title.textContent = `Edit ${entry.entryType === "nap" ? "nap" : "sleep"}`;
  els.start.value = entry.start ? toDateTimeLocalValue(entry.start) : "";
  els.wake.value = entry.wake ? toDateTimeLocalValue(entry.wake) : "";
  // Only the free-text part is editable; mood and tags are kept as-is.
  els.note.value = entry.note;
  $$("[data-quality]", els.qualityGrid).forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.quality === entry.quality));
  });
  setStatus("");
  resetDelete();
  updateDuration();
  sheet.open();
}

function updateDuration() {
  const start = parseDateTimeLocal(els.start.value);
  const wake = parseDateTimeLocal(els.wake.value);
  if (!start || !wake || wake <= start) {
    els.duration.textContent = "";
    return;
  }
  const logDate = parseDateKey(editing?.entryType === "nap" ? dateKey(start) : sleepLogDate(start));
  els.duration.textContent = `${formatDuration(minutesBetween(start, wake))} · counts for ${formatLongDate(logDate)}`;
}

function setStatus(message) {
  els.status.textContent = message;
  show(els.status, Boolean(message));
}

function refresh() {
  const auth = getAuth();
  if (auth) refreshEntries(auth.profile);
}

async function save() {
  if (!editing) return;
  const start = parseDateTimeLocal(els.start.value);
  const wake = parseDateTimeLocal(els.wake.value);

  if (!start || !wake || wake <= start) {
    setStatus("Wake time has to be after the start time.");
    return;
  }

  const payload = buildEntryPayload({
    entryId: editing.entryId,
    entryType: editing.entryType,
    start,
    wake,
    quality: $("[data-quality][aria-pressed='true']", els.qualityGrid)?.dataset.quality || "",
    notes: buildNotes(editing.tags, els.note.value.trim(), editing.mood),
    reflectionPrompt: editing.reflectionPrompt,
    reflection: editing.reflection
  });
  payload.createdAt = editing.createdAt;

  await withBusy([els.save, els.delete], async () => {
    try {
      await updateEntry(payload);
      upsertLocalEntry(payload);
      sheet.close();
      toast("Entry updated", { type: "success" });
      refresh();
    } catch (error) {
      setStatus(error.kind === "network" ? "You're offline. Edits need a connection." : error.message);
    }
  });
}

async function remove() {
  if (!editing) return;
  const { entryId } = editing;

  await withBusy([els.delete, els.save], async () => {
    try {
      await deleteEntry(entryId);
      removeLocalEntry(entryId);
      sheet.close();
      toast("Entry deleted", { type: "success" });
      refresh();
    } catch (error) {
      setStatus(error.kind === "network" ? "You're offline. Deleting needs a connection." : error.message);
    }
  });
}
