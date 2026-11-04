import { fetchEntries } from "./api.js";
import { normalizeEntry } from "./lib/entries.js";
import { getQueueState } from "./queue.js";
import { KEYS, readJson, remove, writeJson } from "./storage.js";

// The single source of entries for the home screen and dashboard.
// The last server response is cached so the app renders instantly on
// launch (Apps Script can take a few seconds) and then refreshes.

const listeners = new Set();
let state = { entries: [], status: "idle", error: null, hasData: false };
let raw = [];
let inFlight = null;

export function subscribeEntries(listener) {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

export function getEntriesState() {
  return state;
}

export function findEntry(entryId) {
  return state.entries.find((entry) => entry.entryId === entryId) || null;
}

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener(state));
}

// Queued (not yet synced) entries are shown too, so a night saved offline
// still appears on the home screen.
function buildEntries() {
  const ids = new Set(raw.map((entry) => entry.entryId));
  const queued = getQueueState().pending.filter((entry) => !ids.has(entry.entryId));
  return [...raw, ...queued].map(normalizeEntry).filter(Boolean);
}

export function loadCachedEntries(profile) {
  const cache = readJson(KEYS.entriesCache, null);
  raw = cache?.profile === profile && Array.isArray(cache.entries) ? cache.entries : [];
  setState({ entries: buildEntries(), hasData: Boolean(cache?.profile === profile), status: "idle", error: null });
}

export function refreshEntries(profile) {
  if (inFlight) return inFlight;

  setState({ status: "loading", error: null });
  inFlight = fetchEntries()
    .then((result) => {
      raw = result.entries || [];
      writeJson(KEYS.entriesCache, { profile, entries: raw, savedAt: Date.now() });
      setState({ entries: buildEntries(), status: "ready", hasData: true });
    })
    .catch((error) => {
      setState({ status: "error", error });
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

// Optimistic updates so the UI reflects a change before the refresh lands.
export function upsertLocalEntry(payload) {
  raw = [...raw.filter((entry) => entry.entryId !== payload.entryId), payload];
  setState({ entries: buildEntries() });
}

export function removeLocalEntry(entryId) {
  raw = raw.filter((entry) => entry.entryId !== entryId);
  setState({ entries: buildEntries() });
}

export function rebuildEntries() {
  setState({ entries: buildEntries() });
}

export function clearEntries() {
  raw = [];
  remove(KEYS.entriesCache);
  setState({ entries: [], status: "idle", error: null, hasData: false });
}
