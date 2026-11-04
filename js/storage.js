// Key names are unchanged from v1 so existing settings and an in-progress
// sleep survive the upgrade.
export const KEYS = {
  auth: "sleepProfileSession",
  session: "sleepSession",
  goal: "sleepGoalHours",
  wakeTime: "sleepWakeTime",
  theme: "sleepTheme",
  morningRoutine: "morningRoutineEnabled",
  queue: "sleepPendingEntries",
  failed: "sleepFailedEntries",
  entriesCache: "sleepEntriesCache",
  prefs: "sleepPrefs",
  prefsDirty: "sleepPrefsDirty",
  promptHistory: "sleepPromptHistory",
  recapDismissed: "sleepRecapDismissed",
  tab: "sleepTab",
  dim: "sleepDim",
  monthDismissed: "sleepMonthDismissed"
};

// localStorage can throw (private mode, storage full), and nothing here
// should take the app down with it.
export function readJson(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore: worst case a convenience setting isn't remembered.
  }
}

export function readString(key, fallback = "") {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeString(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // See writeJson.
  }
}

export function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // See writeJson.
  }
}
