import { subscribeEntries } from "./entries-store.js";
import { moodText } from "./lib/entries.js";
import { moodSummary, onThisDay } from "./lib/insights.js";
import { countWords } from "./lib/routines.js";
import { splitEntries } from "./lib/stats.js";
import { formatCompact, formatDuration, formatLongDate, formatMonth, parseDateKey } from "./lib/time.js";
import { $, escapeHtml, show } from "./ui.js";

// Journal tab: "on this day" memories, how mood relates to sleep, and
// every night-routine reflection, newest first, by month.

const els = {
  memories: $("#memories"),
  mood: $("#moodCard"),
  list: $("#journalList"),
  stats: $("#journalStats"),
  search: $("#journalSearch")
};

const QUALITY_WORDS = ["", "Bad", "Meh", "Good", "Amazing"];
let reflections = [];

export function initJournal() {
  els.search.addEventListener("input", renderList);
  subscribeEntries((state) => {
    const { sleeps } = splitEntries(state.entries);
    reflections = sleeps.filter((entry) => entry.reflection);
    renderMemories();
    renderMood(sleeps);
    renderList();
  });
}

function excerpt(text, length = 160) {
  return text.length > length ? `${text.slice(0, length).trim()}…` : text;
}

function renderMemories() {
  const memories = onThisDay(reflections);
  els.memories.innerHTML = memories.map(({ label, entry }) => `
    <article class="memory">
      <span class="eyebrow">${label} · ${escapeHtml(formatLongDate(parseDateKey(entry.date)))}</span>
      <p class="journal-prompt">${escapeHtml(entry.reflectionPrompt || "Reflection")}</p>
      <p class="journal-text">${escapeHtml(excerpt(entry.reflection))}</p>
    </article>
  `).join("");
  show(els.memories, memories.length > 0);
}

function renderMood(sleeps) {
  const summary = moodSummary(sleeps);
  show(els.mood, Boolean(summary));
  if (!summary) return;

  els.mood.innerHTML = `
    <div class="insight-head">
      <span class="eyebrow">Mood &amp; sleep</span>
      <span class="badge badge-none">${summary.tracked} ${summary.tracked === 1 ? "night" : "nights"}</span>
    </div>
    ${summary.rows.length ? `
      <ul class="recap-list">
        ${summary.rows.map((row) => `
          <li>
            <span>${row.emoji} ${row.label} <small class="muted">×${row.nights}</small></span>
            <strong>${formatDuration(row.averageMinutes)}
              <small class="${row.deltaMinutes >= 0 ? "delta-good" : "delta-warn"}">${row.deltaMinutes >= 0 ? "+" : "−"}${formatCompact(row.deltaMinutes)}</small>
              ${row.quality ? `<small class="muted">· ${QUALITY_WORDS[Math.round(row.quality)]}</small>` : ""}
            </strong>
          </li>
        `).join("")}
      </ul>
      <p class="muted small">How long you slept after going to bed feeling each way, compared with your average.</p>
    ` : '<p class="small">Pick a mood a couple more nights to see how it affects your sleep.</p>'}
  `;
}

function highlight(text, query) {
  const safe = escapeHtml(text);
  if (!query) return safe;
  const pattern = new RegExp(`(${escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  return safe.replace(pattern, "<mark>$1</mark>");
}

function renderList() {
  const query = els.search.value.trim();
  const needle = query.toLowerCase();
  const shown = needle
    ? reflections.filter((entry) => `${entry.reflectionPrompt} ${entry.reflection} ${entry.mood}`.toLowerCase().includes(needle))
    : reflections;

  const totalWords = reflections.reduce((sum, entry) => sum + countWords(entry.reflection), 0);
  els.stats.textContent = reflections.length
    ? `${reflections.length} ${reflections.length === 1 ? "entry" : "entries"} · ${totalWords.toLocaleString()} words`
    : "";

  if (!reflections.length) {
    els.list.innerHTML = '<p class="muted small empty">Your night-routine answers will collect here.</p>';
    return;
  }
  if (!shown.length) {
    els.list.innerHTML = `<p class="muted small empty">Nothing matches “${escapeHtml(query)}”.</p>`;
    return;
  }

  let month = "";
  els.list.innerHTML = shown.map((entry) => {
    const date = parseDateKey(entry.date) || new Date(entry.sortTime);
    const label = formatMonth(date);
    const heading = label !== month ? `<h3 class="journal-month">${escapeHtml(label)}</h3>` : "";
    month = label;
    return `
      ${heading}
      <article class="journal-entry">
        <div class="journal-meta">
          <span>${escapeHtml(formatLongDate(date))}</span>
          <span>${entry.mood ? `<span class="mood-tag">${moodText(entry.mood)}</span> · ` : ""}${countWords(entry.reflection)} words</span>
        </div>
        <p class="journal-prompt">${highlight(entry.reflectionPrompt || "Reflection", query)}</p>
        <p class="journal-text">${highlight(entry.reflection, query)}</p>
      </article>
    `;
  }).join("");
}
