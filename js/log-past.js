import { addMinutes, formatDuration, minutesBetween, parseDateTimeLocal, toDateTimeLocalValue, withClockTime } from "./lib/time.js";
import { getGoalMinutes, getWakeTime } from "./prefs.js";
import { $, $$, setupSheet, show } from "./ui.js";

// Sheet for adding a sleep or nap after the fact. It only collects the
// times; rating and saving reuse the normal review screen.

const els = {
  sheet: $("#logPastSheet"),
  form: $("#logPastForm"),
  start: $("#logPastStart"),
  wake: $("#logPastWake"),
  duration: $("#logPastDuration"),
  status: $("#logPastStatus")
};

const MAX_MINUTES = 20 * 60;
let sheet = null;
let onContinue = () => {};

export function initLogPast({ onPicked }) {
  sheet = setupSheet(els.sheet);
  onContinue = onPicked;

  $$("input[name='logPastType']", els.form).forEach((radio) => {
    radio.addEventListener("change", () => setDefaults(radio.value));
  });
  els.start.addEventListener("input", updateDuration);
  els.wake.addEventListener("input", updateDuration);
  els.form.addEventListener("submit", handleSubmit);
}

export function openLogPast(type = "sleep") {
  $(`input[name='logPastType'][value='${type}']`, els.form).checked = true;
  setDefaults(type);
  sheet.open();
}

function selectedType() {
  return $("input[name='logPastType']:checked", els.form)?.value || "sleep";
}

// Sensible starting values: last night ending at your usual wake time,
// or a 30-minute nap ending now.
function setDefaults(type) {
  const now = new Date();
  let start;
  let wake;

  if (type === "nap") {
    wake = now;
    start = addMinutes(now, -30);
  } else {
    // Usual wake time today, or now if that hasn't happened yet.
    wake = withClockTime(now, getWakeTime());
    if (wake > now) wake = now;
    start = addMinutes(wake, -getGoalMinutes());
  }

  els.start.value = toDateTimeLocalValue(start);
  els.wake.value = toDateTimeLocalValue(wake);
  show(els.status, false);
  updateDuration();
}

function updateDuration() {
  const start = parseDateTimeLocal(els.start.value);
  const wake = parseDateTimeLocal(els.wake.value);
  els.duration.textContent = start && wake && wake > start ? `Duration: ${formatDuration(minutesBetween(start, wake))}` : "";
}

function handleSubmit(event) {
  event.preventDefault();
  const start = parseDateTimeLocal(els.start.value);
  const wake = parseDateTimeLocal(els.wake.value);

  const problem =
    !start || !wake ? "Fill in both times."
      : wake <= start ? "Wake time has to be after the start time."
        : wake > new Date() ? "Wake time can't be in the future."
          : minutesBetween(start, wake) > MAX_MINUTES ? "That's over 20 hours. Check the dates."
            : "";

  if (problem) {
    els.status.textContent = problem;
    show(els.status);
    return;
  }

  sheet.close();
  onContinue({ entryType: selectedType(), start, wake });
}
