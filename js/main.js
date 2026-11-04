import { getAuth, hasLegacyAuth, logout, setAuthLostHandler, upgradeLegacyAuth } from "./api.js";
import { hideAuthView, initAuth, showAuthView } from "./auth.js";
import { initDashboard } from "./dashboard.js";
import { initEditor, openEditor } from "./editor.js";
import { initGestures } from "./gestures.js";
import { clearEntries, findEntry, getEntriesState, loadCachedEntries, refreshEntries } from "./entries-store.js";
import { handleQuickstart, initHome, renderHome, resetHome, reviewPastEntry, tick } from "./home.js";
import { initJournal } from "./journal.js";
import { initLogPast, openLogPast } from "./log-past.js";
import { applyDim, applyTheme, getTheme, syncPrefs } from "./prefs.js";
import { discardFailed, flushQueue, getQueueState, retryFailed, subscribeQueue } from "./queue.js";
import { initRoutineEditor } from "./routine-editor.js";
import { initSettings } from "./settings.js";
import { KEYS, remove } from "./storage.js";
import { initTabs, showTabBar } from "./tabs.js";
import { $, show, toast } from "./ui.js";

// Refresh when the app comes back to the foreground after this long, so
// opening it in the morning shows last night without a manual refresh.
const RESUME_REFRESH_MS = 5 * 60 * 1000;

const els = {
  boot: $("#bootView"),
  app: $("#appView"),
  syncBanner: $("#syncBanner"),
  syncBannerText: $("#syncBannerText"),
  syncBannerActions: $("#syncBannerActions"),
  syncRetry: $("#syncRetryButton"),
  syncDiscard: $("#syncDiscardButton")
};

let lastRefreshAt = 0;

function init() {
  applyTheme(getTheme());

  initAuth({
    onLoggedIn: (auth, created) => {
      toast(created ? `Profile created. Welcome, ${auth.profile}!` : `Welcome back, ${auth.profile}`, { type: "success" });
      showApp();
    }
  });
  initHome({ openLogPast });
  initLogPast({ onPicked: reviewPastEntry });
  initEditor();
  initDashboard({ onRefresh: () => refresh({ announce: true }) });
  initJournal();
  initRoutineEditor();
  initSettings({ onLogout: handleLogout });
  initTabs();
  initGestures({ area: els.app, onRefresh: () => refresh({ announce: true }) });

  setAuthLostHandler((message) => {
    showLoggedOut(message);
    toast(message, { type: "error" });
  });

  // Anything with data-entry-id (bars, calendar details, last night card)
  // opens the editor.
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-entry-id]");
    if (!trigger || !trigger.dataset.entryId) return;
    const entry = findEntry(trigger.dataset.entryId);
    if (entry) openEditor(entry);
  });

  subscribeQueue(renderSyncBanner);
  els.syncRetry.addEventListener("click", () => retryFailed().then(afterFlush));
  els.syncDiscard.addEventListener("click", () => {
    discardFailed();
    toast("Unsynced entries discarded");
  });
  window.addEventListener("online", () => {
    renderSyncBanner();
    flushQueue().then(afterFlush);
  });
  window.addEventListener("offline", renderSyncBanner);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !getAuth()) return;
    tick();
    renderHome();
    if (Date.now() - lastRefreshAt > RESUME_REFRESH_MS) refresh();
  });

  const clock = () => {
    tick();
    applyDim();
  };
  clock();
  setInterval(clock, 1000);
  registerServiceWorker();
  start();
}

async function start() {
  if (hasLegacyAuth()) {
    // One-time upgrade from v1, which stored the PIN on the device.
    try {
      await upgradeLegacyAuth();
    } catch (error) {
      if (!getAuth()) {
        showLoggedOut("Please log in again to finish the upgrade.");
        return;
      }
      toast(error.message, { type: "error", duration: 10000 });
    }
  }

  if (getAuth()) showApp();
  else showLoggedOut();
}

function showApp() {
  const auth = getAuth();
  show(els.boot, false);
  hideAuthView();
  show(els.app);
  showTabBar(true);

  loadCachedEntries(auth.profile);
  renderHome();
  renderSyncBanner();
  refresh();
  flushQueue().then(afterFlush);
  syncPrefs();

  const quickstart = new URLSearchParams(window.location.search).get("quickstart");
  if (quickstart) {
    window.history.replaceState({}, "", window.location.pathname);
    handleQuickstart(quickstart);
  }
}

function showLoggedOut(message = "") {
  show(els.boot, false);
  show(els.app, false);
  showTabBar(false);
  resetHome();
  showAuthView(message);
}

async function handleLogout() {
  await logout();
  remove(KEYS.session);
  clearEntries();
  showLoggedOut();
  toast("Logged out");
}

async function refresh({ announce = false } = {}) {
  const auth = getAuth();
  if (!auth) return;
  lastRefreshAt = Date.now();
  await refreshEntries(auth.profile);

  const state = getEntriesState();
  if (!announce) return;
  if (state.status === "error") toast(`Couldn't refresh: ${state.error.message}`, { type: "error" });
  else toast("Up to date", { type: "success", duration: 1600 });
}

function afterFlush({ synced } = {}) {
  if (!synced) return;
  toast(`Synced ${synced} saved ${synced === 1 ? "entry" : "entries"}`, { type: "success" });
  refresh();
}

function renderSyncBanner() {
  const { pending, failed } = getQueueState();
  let message = "";
  let state = "";

  if (failed.length) {
    message = `${failed.length} ${failed.length === 1 ? "entry" : "entries"} couldn't sync: ${failed[0].error || "rejected by the server"}`;
    state = "error";
  } else if (!navigator.onLine) {
    message = pending.length
      ? `You're offline. ${pending.length} ${pending.length === 1 ? "entry" : "entries"} will sync when you're back.`
      : "You're offline. New entries will sync when you're back.";
    state = "offline";
  } else if (pending.length) {
    message = `${pending.length} ${pending.length === 1 ? "entry" : "entries"} waiting to sync…`;
    state = "pending";
  }

  els.syncBannerText.textContent = message;
  els.syncBanner.dataset.state = state;
  show(els.syncBanner, Boolean(message));
  show(els.syncBannerActions, Boolean(failed.length));
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || window.location.protocol === "file:") return;
  navigator.serviceWorker.register("sw.js").catch(() => {
    // Offline support is a bonus; the app works without it.
  });
}

init();
