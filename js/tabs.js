import { KEYS, readString, writeString } from "./storage.js";
import { $, $$, show } from "./ui.js";

const TABS = ["today", "trends", "journal"];
const bar = $("#tabBar");
let current = "today";

export function initTabs() {
  bar.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tab]");
    if (button) selectTab(button.dataset.tab);
  });
  const saved = readString(KEYS.tab);
  selectTab(TABS.includes(saved) ? saved : "today", { scroll: false });
}

export function showTabBar(visible) {
  show(bar, visible);
}

export function selectTab(tab, { scroll = true } = {}) {
  current = tab;
  writeString(KEYS.tab, tab);
  $$("[data-panel]").forEach((panel) => show(panel, panel.dataset.panel === tab));
  $$("[data-tab]", bar).forEach((button) => {
    if (button.dataset.tab === tab) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (scroll) window.scrollTo({ top: 0 });
}

export function currentTab() {
  return current;
}
