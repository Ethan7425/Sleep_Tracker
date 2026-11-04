import { currentTab, selectTab } from "./tabs.js";
import { $ } from "./ui.js";

// Touch gestures: swipe left/right to change tab, pull down at the top of
// the page to refresh. Both stay out of the way of text fields, open
// sheets and the iOS back-swipe edge.

const TABS = ["today", "trends", "journal"];
const SWIPE_MIN_X = 70;
const SWIPE_MAX_MS = 600;
const EDGE_PX = 24;
const PULL_TRIGGER = 70;
const PULL_MAX = 110;

const indicator = $("#pullIndicator");
let start = null;
let pulling = false;
let refreshing = false;

function ignoreTarget(target) {
  return Boolean(
    document.querySelector("dialog[open]") ||
    target.closest("input, textarea, select, [contenteditable], .calendar-scroll, [data-no-swipe]")
  );
}

export function initGestures({ area, onRefresh, isEnabled = () => true }) {
  area.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1 || !isEnabled() || ignoreTarget(event.target)) {
      start = null;
      return;
    }
    const touch = event.touches[0];
    start = { x: touch.clientX, y: touch.clientY, time: Date.now(), atTop: window.scrollY <= 0 };
    pulling = false;
  }, { passive: true });

  area.addEventListener("touchmove", (event) => {
    if (!start || refreshing) return;
    const touch = event.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (start.atTop && dy > 10 && dy > Math.abs(dx) * 1.5) {
      pulling = true;
      const distance = Math.min(PULL_MAX, dy / 2);
      indicator.style.setProperty("--pull", `${distance}px`);
      indicator.style.setProperty("--pull-turn", `${dy * 1.5}deg`);
      indicator.classList.toggle("is-ready", distance >= PULL_TRIGGER);
      indicator.classList.add("is-visible");
    }
  }, { passive: true });

  area.addEventListener("touchend", async (event) => {
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const quick = Date.now() - start.time < SWIPE_MAX_MS;
    const fromEdge = start.x < EDGE_PX || start.x > window.innerWidth - EDGE_PX;
    const wasPulling = pulling;
    start = null;
    pulling = false;

    if (wasPulling) {
      await finishPull(dy / 2 >= PULL_TRIGGER, onRefresh);
      return;
    }

    if (quick && !fromEdge && Math.abs(dx) >= SWIPE_MIN_X && Math.abs(dx) > Math.abs(dy) * 2) {
      const index = TABS.indexOf(currentTab());
      const next = TABS[index + (dx < 0 ? 1 : -1)];
      if (next) selectTab(next);
    }
  }, { passive: true });
}

async function finishPull(triggered, onRefresh) {
  if (!triggered) {
    resetIndicator();
    return;
  }
  refreshing = true;
  indicator.classList.add("is-refreshing");
  indicator.style.setProperty("--pull", `${PULL_TRIGGER}px`);
  try {
    await onRefresh();
  } finally {
    refreshing = false;
    resetIndicator();
  }
}

function resetIndicator() {
  indicator.classList.remove("is-visible", "is-ready", "is-refreshing");
  indicator.style.setProperty("--pull", "0px");
}
