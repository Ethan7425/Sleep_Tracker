import { MOODS } from "./lib/entries.js";
import { countWords, pickFresh, recentLimit } from "./lib/routines.js";
import { getRoutines } from "./prefs.js";
import { KEYS, readJson, writeJson } from "./storage.js";
import { $, $$, escapeHtml, show } from "./ui.js";

// The night routine screen, built from the editable routine settings:
// an optional mood check-in, an optional journal question with a word
// minimum, one random stretch, and the fixed checklist.

const els = {
  moodBlock: $("#moodBlock"),
  moodGrid: $("#moodGrid"),
  reflectionBlock: $("#reflectionBlock"),
  prompt: $("#reflectionPrompt"),
  newPrompt: $("#newPromptButton"),
  input: $("#reflectionInput"),
  wordCount: $("#wordCount"),
  tasks: $("#nightTaskList"),
  status: $("#nightRoutineStatus")
};

let current = null;

export function initNightRoutine() {
  els.moodGrid.innerHTML = MOODS
    .map((mood) => `
      <button class="mood-chip" type="button" role="radio" aria-checked="false" data-mood="${mood.value}">
        <span aria-hidden="true">${mood.emoji}</span>${mood.label}
      </button>
    `)
    .join("");

  // Single choice; tapping the selected mood again clears it.
  els.moodGrid.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-mood]");
    if (!chip) return;
    const wasChecked = chip.getAttribute("aria-checked") === "true";
    $$("[data-mood]", els.moodGrid).forEach((item) => item.setAttribute("aria-checked", "false"));
    if (!wasChecked) chip.setAttribute("aria-checked", "true");
  });

  els.newPrompt.addEventListener("click", () => {
    if (!current) return;
    current.prompt = pickPrompt([current.prompt]);
    els.prompt.textContent = current.prompt;
    els.input.focus();
  });
  els.input.addEventListener("input", () => {
    renderWordCount();
    show(els.status, false);
  });
}

function pickPrompt(alsoAvoid = []) {
  const { prompts } = getRoutines().night;
  const history = readJson(KEYS.promptHistory, []);
  return pickFresh(prompts, [...history, ...alsoAvoid]);
}

function remember(prompt) {
  const { prompts } = getRoutines().night;
  const history = readJson(KEYS.promptHistory, []).filter((item) => item !== prompt);
  writeJson(KEYS.promptHistory, [prompt, ...history].slice(0, recentLimit(prompts.length)));
}

export function isNightRoutineEnabled() {
  return getRoutines().night.enabled;
}

export function prepareNightRoutine() {
  const { night } = getRoutines();
  const stretch = night.stretches.length ? night.stretches[Math.floor(Math.random() * night.stretches.length)] : "";
  const useReflection = night.reflection && night.prompts.length > 0;

  current = {
    prompt: useReflection ? pickPrompt() : "",
    minWords: useReflection ? night.minWords : 0,
    useReflection
  };

  show(els.moodBlock, night.mood);
  $$("[data-mood]", els.moodGrid).forEach((chip) => chip.setAttribute("aria-checked", "false"));
  show(els.reflectionBlock, useReflection);
  show(els.newPrompt, night.prompts.length > 1);
  els.prompt.textContent = current.prompt;
  els.input.value = "";
  els.tasks.innerHTML = [stretch, ...night.checklist]
    .filter(Boolean)
    .map((task) => `<label class="task"><input type="checkbox"><span>${escapeHtml(task)}</span></label>`)
    .join("");
  show(els.status, false);
  renderWordCount();

  return { focus: useReflection ? els.input : null };
}

function renderWordCount() {
  if (!current?.useReflection) return;
  const words = countWords(els.input.value);
  const target = current.minWords;
  els.wordCount.textContent = target ? `${words} / ${target} words` : `${words} ${words === 1 ? "word" : "words"}`;
  els.wordCount.classList.toggle("is-done", words >= target);
}

// Returns the reflection to save, or null after showing what's missing.
export function completeNightRoutine() {
  const text = els.input.value.trim();
  const words = countWords(text);
  const unchecked = $$("input[type='checkbox']", els.tasks).filter((box) => !box.checked).length;

  let problem = "";
  if (current.useReflection && words < Math.max(1, current.minWords)) {
    const missing = Math.max(1, current.minWords) - words;
    problem = `Keep going: ${missing} more ${missing === 1 ? "word" : "words"}. Write a bit more about it.`;
  } else if (unchecked) {
    problem = `Tick off the ${unchecked === 1 ? "last item" : `${unchecked} items`} first.`;
  }

  if (problem) {
    els.status.textContent = problem;
    show(els.status);
    if (current.useReflection && words < current.minWords) els.input.focus();
    return null;
  }

  if (current.useReflection) remember(current.prompt);
  return {
    mood: $("[data-mood][aria-checked='true']", els.moodGrid)?.dataset.mood || "",
    reflection: current.useReflection ? text : "",
    reflectionPrompt: current.useReflection ? current.prompt : ""
  };
}
