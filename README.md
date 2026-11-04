# Nemuri 眠り

A quiet sleep tracker and night journal. It's a static PWA on GitHub Pages that
logs sleep, naps and journal entries to your own Google Sheet through a Google
Apps Script web app. No build step, no paid services.

## Layout

```
index.html            app shell
css/                  tokens (themes) → base → components → home → dashboard
js/main.js            entry point: boot, wiring, sync banner
js/api.js             Apps Script calls, session token, error kinds
js/prefs.js           goal / wake time / routines (synced) + theme
js/entries-store.js   cached entries shared by every tab
js/queue.js           offline queue (retries without duplicates)
js/tabs.js            Today / Trends / Journal tab bar
js/home.js            home card: idle → routine → active → review → morning
js/today.js           last night + score, sleep debt, forecast, weekly recap
js/night-routine.js   journal question + checklist before sleep
js/dashboard.js       Trends tab: tiles, night bars, comparisons
js/calendar.js        month calendar + day details
js/journal.js         Journal tab: on this day, mood & sleep, search
js/cards.js           weekly recap, monthly report, chronotype cards
js/gestures.js        swipe between tabs, pull to refresh
js/editor.js          edit/delete sheet
js/log-past.js        "log past" sheet
js/routine-editor.js  Settings → Routines editor
js/settings.js        settings sheet
js/lib/               pure logic (time, entries, stats, insights, routines), unit-tested
backend/Code.gs       Apps Script backend
tests/                node --test unit tests
```

## Deploying

**Frontend:** push to `main`; GitHub Pages serves it. The service worker is
network-first, so the next launch picks up the new version automatically.

**Backend:** paste `backend/Code.gs` into the Apps Script editor, then
**Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**.
Saving alone does not update the live URL. Opening the `/exec` URL in a
browser shows the live `apiVersion`. The app needs at least v2
(`MIN_API_VERSION` in `js/config.js`); v3 adds syncing routines and settings.

If you create a *new* deployment instead, its URL changes. Update
`SCRIPT_URL` in `js/config.js`.

## Tests

```
npm test        # unit tests for js/lib
npm run serve   # local server on http://127.0.0.1:4173
```
