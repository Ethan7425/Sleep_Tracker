// Network-first for the app's own files: when online you always get the
// latest deploy, and the cache is only a fallback for offline launches.
// That means no manual cache-version bump is needed after a deploy; the
// name below only changes if the cache layout itself changes.
const CACHE_NAME = "nemuri-shell-v5";

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/base.css",
  "./css/components.css",
  "./css/dashboard.css",
  "./css/home.css",
  "./css/journal.css",
  "./css/tokens.css",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-16.png",
  "./icons/favicon-32.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./js/api.js",
  "./js/auth.js",
  "./js/calendar.js",
  "./js/cards.js",
  "./js/config.js",
  "./js/dashboard.js",
  "./js/editor.js",
  "./js/entries-store.js",
  "./js/gestures.js",
  "./js/home.js",
  "./js/journal.js",
  "./js/lib/entries.js",
  "./js/lib/insights.js",
  "./js/lib/routines.js",
  "./js/lib/stats.js",
  "./js/lib/time.js",
  "./js/log-past.js",
  "./js/main.js",
  "./js/night-routine.js",
  "./js/prefs.js",
  "./js/queue.js",
  "./js/routine-editor.js",
  "./js/settings.js",
  "./js/storage.js",
  "./js/tabs.js",
  "./js/today.js",
  "./js/ui.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  // Never touch the Apps Script backend: it's dynamic, cross-origin, and
  // carries auth data that has no business sitting in a cache.
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request, { cache: "no-cache" })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request, { ignoreSearch: request.mode === "navigate" })
          .then((cached) => cached || caches.match("./index.html"))
      )
  );
});
