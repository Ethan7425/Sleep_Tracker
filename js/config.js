// Google Apps Script web app URL (Deploy → Manage deployments → Web app URL).
export const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxqNC2eEQaAPV_3QYZiyCvzikbcn1Ylxd5gY_qnEDbQf8MQnLBkp_8nggSUatBwW4tU-Q/exec";

// Oldest backend (API_VERSION in backend/Code.gs) the app can work with.
// Syncing routines/settings needs v3; on v2 they just stay on this device.
export const MIN_API_VERSION = 2;
export const PREFS_API_VERSION = 3;
export const REQUEST_TIMEOUT_MS = 25000;

export const DEFAULT_GOAL_HOURS = 8;
export const DEFAULT_WAKE_TIME = "08:00";

// After this hour (or before NIGHT_END_HOUR) "Start sleep" becomes the main
// action on the home screen; the rest of the day it's "Start nap". Both are
// always available.
export const EVENING_HOUR = 18;
export const NIGHT_END_HOUR = 4;

// Sessions longer than this were probably left running by accident.
export const STALE_SLEEP_MINUTES = 11 * 60;
export const STALE_NAP_MINUTES = 150;

export const APP_NAME = "Nemuri";

export const THEMES = [
  { id: "yoru", label: "Yoru", note: "夜 night" },
  { id: "asa", label: "Asa", note: "朝 morning" },
  { id: "auto", label: "Auto", note: "follows phone" },
  { id: "sakura", label: "Sakura", note: "桜 blossom" },
  { id: "tva", label: "TVA", note: "terminal" }
];
export const DEFAULT_THEME = "yoru";

// Night dim: a warmer, darker screen between these hours.
export const DIM_START_HOUR = 21;
export const DIM_END_HOUR = 5;
