import { addEntry } from "./api.js";
import { newEntryId } from "./lib/entries.js";
import { KEYS, readJson, remove, writeJson } from "./storage.js";

// Entries that couldn't be sent yet. "pending" retries automatically when
// the connection comes back; "failed" were rejected by the server and wait
// for the user to retry or discard them, instead of vanishing silently.

const listeners = new Set();
let flushing = false;

export function subscribeQueue(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  const snapshot = getQueueState();
  listeners.forEach((listener) => listener(snapshot));
}

// v1 queued the whole request, credentials included. Strip those and make
// sure every entry has a stable ID so retries can't duplicate it.
function sanitize(entry) {
  const { action, profile, pin, token, ...payload } = entry || {};
  return { ...payload, entryId: payload.entryId || newEntryId() };
}

function read(key) {
  const list = readJson(key, []);
  if (!Array.isArray(list)) return [];

  const clean = list.map(sanitize);
  // Persist any IDs just assigned so the next read sees the same ones.
  if (list.some((entry, index) => entry.entryId !== clean[index].entryId || entry.pin || entry.token)) {
    write(key, clean);
  }
  return clean;
}

function write(key, list) {
  if (list.length) writeJson(key, list);
  else remove(key);
}

export function getQueueState() {
  return { pending: read(KEYS.queue), failed: read(KEYS.failed) };
}

export function enqueue(entry) {
  write(KEYS.queue, [...read(KEYS.queue), sanitize(entry)]);
  notify();
}

export async function flushQueue() {
  if (flushing || !navigator.onLine) return { synced: 0 };
  const pending = read(KEYS.queue);
  if (!pending.length) return { synced: 0 };

  flushing = true;
  const stillPending = [];
  const failed = read(KEYS.failed);
  let synced = 0;

  for (const entry of pending) {
    try {
      await addEntry(entry);
      synced += 1;
    } catch (error) {
      if (error.kind === "server") failed.push({ ...entry, error: error.message });
      else stillPending.push(entry);
    }
  }

  flushing = false;
  write(KEYS.queue, stillPending);
  write(KEYS.failed, failed);
  notify();
  return { synced };
}

export function retryFailed() {
  const failed = read(KEYS.failed).map(({ error, ...entry }) => entry);
  write(KEYS.failed, []);
  write(KEYS.queue, [...read(KEYS.queue), ...failed]);
  notify();
  return flushQueue();
}

export function discardFailed() {
  write(KEYS.failed, []);
  notify();
}
