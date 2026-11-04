import { MOODS, TAGS } from "./lib/entries.js";
import { countWords } from "./lib/routines.js";
import { formatCompact, formatDuration, formatLongDate, formatMonth, formatShortDate, formatWeekday, parseDateKey } from "./lib/time.js";
import { escapeHtml } from "./ui.js";

// Summary cards shared by the Today and Trends tabs: weekly recap,
// monthly report and chronotype.

function dismissButton(label) {
  return `<button class="icon-button icon-button-sm" type="button" data-dismiss aria-label="Dismiss ${label}">✕</button>`;
}

function tagLabel(value) {
  return TAGS.find((tag) => tag.value === value)?.label || value;
}

export function renderRecap(container, recap, goalMinutes, { dismissible = false } = {}) {
  container.dataset.key = recap.weekKey;
  const range = `${formatShortDate(recap.start)} – ${formatShortDate(recap.end)}`;
  const notes = [];
  if (recap.averageShift === null) {
    notes.push("First week with data.");
  } else {
    notes.push(Math.abs(recap.averageShift) < 5
      ? "About the same as the week before."
      : `${formatCompact(recap.averageShift)} ${recap.averageShift > 0 ? "more" : "less"} per night than the week before.`);
    if (recap.bedtimeShift !== null && Math.abs(recap.bedtimeShift) >= 5) {
      notes.push(`Bedtime ${formatCompact(recap.bedtimeShift)} ${recap.bedtimeShift > 0 ? "later" : "earlier"}.`);
    }
  }
  const day = (entry) => `${formatWeekday(parseDateKey(entry.date))} ${entry.durationText}`;

  container.innerHTML = `
    <div class="insight-head">
      <span class="eyebrow">Last week · ${escapeHtml(range)}</span>
      ${dismissible ? dismissButton("weekly recap") : ""}
    </div>
    <strong class="insight-value">${formatDuration(recap.averageMinutes)} <small class="muted">average</small></strong>
    <ul class="recap-list">
      <li><span>Nights at your ${formatCompact(goalMinutes)} goal</span><strong>${recap.goalHits}/${recap.count}</strong></li>
      <li><span>Typical bedtime</span><strong>${recap.typicalBedtime}</strong></li>
      ${recap.count > 1 ? `<li><span>Longest · shortest</span><strong>${day(recap.best)} · ${day(recap.worst)}</strong></li>` : ""}
      <li><span>Journal entries</span><strong>${recap.reflections}</strong></li>
    </ul>
    <p class="muted small">${notes.join(" ")}</p>
  `;
}

export function renderMonthly(container, report, goalMinutes, { dismissible = false } = {}) {
  container.dataset.key = report.monthKey;
  const mood = report.topMood && MOODS.find((item) => item.value === report.topMood.value);
  const highlight = report.highlight;
  const excerpt = highlight && highlight.reflection.length > 180 ? `${highlight.reflection.slice(0, 180).trim()}…` : highlight?.reflection;

  container.innerHTML = `
    <div class="insight-head">
      <span class="eyebrow">Monthly report · ${escapeHtml(formatMonth(report.start))}</span>
      ${dismissible ? dismissButton("monthly report") : ""}
    </div>
    <strong class="insight-value">${formatDuration(report.averageMinutes)} <small class="muted">average</small></strong>
    <ul class="recap-list">
      <li><span>Nights logged</span><strong>${report.nights}/${report.daysInMonth}</strong></li>
      <li><span>At your ${formatCompact(goalMinutes)} goal</span><strong>${Math.round((report.goalHits / report.entries) * 100)}%</strong></li>
      ${report.bestWeek ? `<li><span>Best week</span><strong>${escapeHtml(formatShortDate(report.bestWeek.start))} · ${formatDuration(report.bestWeek.averageMinutes)}</strong></li>` : ""}
      ${report.topTags.length ? `<li><span>Most common tags</span><strong>${report.topTags.map((tag) => `${escapeHtml(tagLabel(tag.value))} ×${tag.count}`).join(", ")}</strong></li>` : ""}
      ${mood ? `<li><span>Most common mood</span><strong>${mood.emoji} ${mood.label} ×${report.topMood.count}</strong></li>` : ""}
      <li><span>Journal</span><strong>${report.journalEntries} entries · ${report.journalWords.toLocaleString()} words</strong></li>
    </ul>
    ${highlight ? `
      <figure class="highlight">
        <figcaption>${escapeHtml(formatLongDate(parseDateKey(highlight.date)))} · ${countWords(highlight.reflection)} words</figcaption>
        <blockquote>${escapeHtml(excerpt)}</blockquote>
      </figure>
    ` : ""}
  `;
}

export function renderChronotype(container, result) {
  if (!result.ready) {
    container.innerHTML = `
      <div class="insight-head"><span class="eyebrow">Chronotype</span></div>
      <p class="small">Needs a few more weeks of data: ${result.freeNights}/${result.minFree} weekend nights and ${result.workNights}/${result.minWork} weeknights logged in the last 8 weeks.</p>
    `;
    return;
  }

  const jetlag = result.socialJetlagMinutes;
  container.innerHTML = `
    <div class="insight-head"><span class="eyebrow">Chronotype</span><span class="badge badge-none">${result.freeNights + result.workNights} nights</span></div>
    <strong class="insight-value chronotype-label">${escapeHtml(result.label)}</strong>
    <ul class="recap-list">
      <li><span>Mid-sleep on free days</span><strong>${result.midSleep}</strong></li>
      <li><span>Your natural window</span><strong>${result.naturalBedtime} → ${result.naturalWake}</strong></li>
      <li><span>Social jetlag</span><strong>${formatCompact(jetlag)}</strong></li>
    </ul>
    <p class="muted small">${jetlag >= 60
      ? `Your weekends run ${formatCompact(jetlag)} later than your weekdays. Keeping them within an hour usually makes Monday mornings easier.`
      : "Weekdays and weekends line up well."} Based on when you sleep on Friday and Saturday nights.</p>
  `;
}
