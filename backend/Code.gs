// Nemuri backend — a Google Apps Script web app bound to your sheet.
//
// After every change here: Deploy → Manage deployments → ✏️ Edit →
// Version: "New version" → Deploy. Saving the file alone does NOT update
// the live /exec URL. Opening the /exec URL in a browser shows which
// apiVersion is live, and the app refuses to talk to an outdated one.

const API_VERSION = 3;

var SPREADSHEET_ID = "";

// Set to false once your profile exists so nobody else can create one.
const ALLOW_NEW_PROFILES = true;

const USERS_SHEET_NAME = "Users";
const MAX_ENTRIES_TO_RETURN = 1200;
const SESSION_TTL_DAYS = 365;
const MAX_FAILED_LOGINS = 5;
const LOCKOUT_SECONDS = 15 * 60;
const MAX_PREFS_CHARS = 100000;
const PREFS_CHUNK_CHARS = 8000;

const USER_HEADERS = [
  "Profile",
  "PIN Hash",
  "Salt",
  "Sheet Name",
  "Created At"
];

// New columns are only ever appended so existing rows keep their meaning.
const SLEEP_HEADERS = [
  "Date",
  "Sleep Start",
  "Wake Time",
  "Duration Minutes",
  "Duration Text",
  "Quality",
  "Notes",
  "Created At",
  "Reflection Prompt",
  "Reflection",
  "Entry Type",
  "Entry ID",
  "Start At",
  "Wake At"
];

const COL = {
  date: 0,
  sleepStart: 1,
  wakeTime: 2,
  durationMinutes: 3,
  durationText: 4,
  quality: 5,
  notes: 6,
  createdAt: 7,
  reflectionPrompt: 8,
  reflection: 9,
  entryType: 10,
  entryId: 11,
  startAt: 12,
  wakeAt: 13
};

// Full timestamps are stored as text so Sheets doesn't reparse them and
// drop the timezone offset.
const TEXT_COLUMNS = [COL.startAt, COL.wakeAt];

const ACTIONS = {
  ping: function() { return {}; },
  createProfile: createProfile_,
  loginProfile: loginProfile_,
  logout: logout_,
  getSleepEntries: withSession_(getSleepEntries_),
  addSleepEntry: withSession_(addSleepEntry_),
  updateSleepEntry: withSession_(updateSleepEntry_),
  deleteSleepEntry: withSession_(deleteSleepEntry_),
  getPrefs: withSession_(getPrefs_),
  savePrefs: withSession_(savePrefs_)
};

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const handler = ACTIONS[body.action];

    if (!handler) {
      throw apiError_("Unknown action: " + body.action, "UNKNOWN_ACTION");
    }

    return respond_(Object.assign({ success: true }, handler(body)));
  } catch (error) {
    return respond_({
      success: false,
      message: error.message,
      code: error.code || "SERVER"
    });
  }
}

// Handy health check: open the /exec URL in a browser to see the live version.
function doGet() {
  return respond_({ success: true, message: "Nemuri backend is running." });
}

// ---------- Auth ----------

function createProfile_(body) {
  if (!ALLOW_NEW_PROFILES) {
    throw apiError_("New profiles are disabled on this backend.", "SIGNUPS_CLOSED");
  }

  const profile = normalizeProfile_(body.profile);
  const pin = normalizePin_(body.pin);

  return withLock_(function() {
    const usersSheet = getUsersSheet_();

    if (findUser_(profile)) {
      throw apiError_("That profile already exists. Log in instead.", "EXISTS");
    }

    const salt = Utilities.getUuid();
    const sheetName = uniqueSheetName_("Sleep - " + profile);

    usersSheet.appendRow([profile, hashPin_(pin, salt), salt, sheetName, new Date().toISOString()]);
    getSleepSheet_(sheetName);

    const user = { profile: profile, sheetName: sheetName };
    return { profile: profile, token: issueSession_(user) };
  });
}

function loginProfile_(body) {
  const profile = normalizeProfile_(body.profile);
  const pin = normalizePin_(body.pin);
  assertNotLockedOut_(profile);

  const user = findUser_(profile);

  if (!user || hashPin_(pin, user.salt) !== user.pinHash) {
    recordFailedLogin_(profile);
    throw apiError_("Profile name or PIN is wrong.", "LOGIN");
  }

  clearFailedLogins_(profile);
  return { profile: user.profile, token: issueSession_(user) };
}

function logout_(body) {
  if (body.token) {
    PropertiesService.getScriptProperties().deleteProperty(sessionKey_(body.token));
  }
  return {};
}

// Sessions live in Script Properties keyed by a hash of the token, so the
// raw token only ever exists on the device that logged in.
function issueSession_(user) {
  const token = Utilities.getUuid() + Utilities.getUuid();
  const props = PropertiesService.getScriptProperties();

  pruneExpiredSessions_(props);
  props.setProperty(sessionKey_(token), JSON.stringify({
    profile: user.profile,
    sheetName: user.sheetName,
    expiresAt: Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  }));

  return token;
}

function withSession_(handler) {
  return function(body) {
    return handler(requireSession_(body), body);
  };
}

function requireSession_(body) {
  const token = String(body.token || "");
  if (!token) throw apiError_("Please log in again.", "AUTH");

  const props = PropertiesService.getScriptProperties();
  const key = sessionKey_(token);
  const raw = props.getProperty(key);
  if (!raw) throw apiError_("Your session expired. Log in again.", "AUTH");

  const session = JSON.parse(raw);

  if (session.expiresAt < Date.now()) {
    props.deleteProperty(key);
    throw apiError_("Your session expired. Log in again.", "AUTH");
  }

  if (String(body.profile || "").toLowerCase() !== session.profile.toLowerCase()) {
    throw apiError_("Please log in again.", "AUTH");
  }

  return session;
}

function sessionKey_(token) {
  return "session:" + sha256Hex_(String(token));
}

function pruneExpiredSessions_(props) {
  const all = props.getProperties();
  const now = Date.now();

  Object.keys(all).forEach(function(key) {
    if (key.indexOf("session:") !== 0) return;
    try {
      if (JSON.parse(all[key]).expiresAt < now) props.deleteProperty(key);
    } catch (error) {
      props.deleteProperty(key);
    }
  });
}

function assertNotLockedOut_(profile) {
  const failures = Number(CacheService.getScriptCache().get(failedLoginKey_(profile))) || 0;
  if (failures >= MAX_FAILED_LOGINS) {
    throw apiError_("Too many wrong PINs. Try again in 15 minutes.", "LOCKED");
  }
}

function recordFailedLogin_(profile) {
  const cache = CacheService.getScriptCache();
  const key = failedLoginKey_(profile);
  const failures = Number(cache.get(key)) || 0;
  cache.put(key, String(failures + 1), LOCKOUT_SECONDS);
}

function clearFailedLogins_(profile) {
  CacheService.getScriptCache().remove(failedLoginKey_(profile));
}

function failedLoginKey_(profile) {
  return "failed-login:" + profile.toLowerCase();
}

// ---------- Entries ----------

function getSleepEntries_(session) {
  const sheet = getSleepSheet_(session.sheetName);
  const rows = sheet.getDataRange().getValues().slice(1);

  // Rows imported before Entry ID existed get one on first read, written
  // back in a single call instead of one call per row.
  const missingIds = rows.some(function(row) { return hasContent_(row) && !row[COL.entryId]; });
  if (missingIds && rows.length) {
    withLock_(function() {
      const ids = rows.map(function(row) {
        if (hasContent_(row) && !row[COL.entryId]) row[COL.entryId] = Utilities.getUuid();
        return [row[COL.entryId] || ""];
      });
      sheet.getRange(2, COL.entryId + 1, ids.length, 1).setValues(ids);
    });
  }

  const entries = rows
    .filter(hasContent_)
    .map(function(row) {
      return {
        entryId: String(row[COL.entryId] || ""),
        date: formatSheetDate_(row[COL.date]),
        sleepStart: formatSheetTime_(row[COL.sleepStart]),
        wakeTime: formatSheetTime_(row[COL.wakeTime]),
        durationMinutes: Number(row[COL.durationMinutes]) || 0,
        durationText: String(row[COL.durationText] || ""),
        quality: String(row[COL.quality] || "").toLowerCase(),
        notes: String(row[COL.notes] || ""),
        createdAt: formatTimestamp_(row[COL.createdAt]),
        reflectionPrompt: String(row[COL.reflectionPrompt] || ""),
        reflection: String(row[COL.reflection] || ""),
        entryType: normalizeEntryType_(row[COL.entryType]),
        startAt: formatTimestamp_(row[COL.startAt]),
        wakeAt: formatTimestamp_(row[COL.wakeAt])
      };
    })
    .reverse()
    .slice(0, MAX_ENTRIES_TO_RETURN);

  return { entries: entries };
}

// The client generates the entry ID, so a retried request (e.g. from the
// offline queue after a dropped response) is recognised instead of
// creating a duplicate row.
function addSleepEntry_(session, body) {
  return withLock_(function() {
    const sheet = getSleepSheet_(session.sheetName);
    const entryId = String(body.entryId || "") || Utilities.getUuid();

    if (findEntryRowNumber_(sheet, entryId)) {
      return { entryId: entryId, duplicate: true };
    }

    const row = new Array(SLEEP_HEADERS.length).fill("");
    row[COL.date] = body.date || "";
    row[COL.sleepStart] = body.sleepStart || "";
    row[COL.wakeTime] = body.wakeTime || "";
    row[COL.durationMinutes] = Number(body.durationMinutes) || 0;
    row[COL.durationText] = body.durationText || "";
    row[COL.quality] = body.quality || "";
    row[COL.notes] = body.notes || "";
    row[COL.createdAt] = body.createdAt || new Date().toISOString();
    row[COL.reflectionPrompt] = body.reflectionPrompt || "";
    row[COL.reflection] = body.reflection || "";
    row[COL.entryType] = normalizeEntryType_(body.entryType);
    row[COL.entryId] = entryId;
    row[COL.startAt] = body.startAt || "";
    row[COL.wakeAt] = body.wakeAt || "";

    sheet.appendRow(row);
    return { entryId: entryId };
  });
}

function updateSleepEntry_(session, body) {
  return withLock_(function() {
    const sheet = getSleepSheet_(session.sheetName);
    const rowNumber = requireEntryRow_(sheet, body.entryId);
    const row = sheet.getRange(rowNumber, 1, 1, SLEEP_HEADERS.length).getValues()[0];

    ["date", "sleepStart", "wakeTime", "durationText", "startAt", "wakeAt"].forEach(function(field) {
      if (body[field]) row[COL[field]] = body[field];
    });
    ["quality", "notes"].forEach(function(field) {
      if (body[field] !== undefined) row[COL[field]] = body[field];
    });
    if (body.durationMinutes !== undefined && body.durationMinutes !== "") {
      row[COL.durationMinutes] = Number(body.durationMinutes) || 0;
    }
    if (body.entryType) row[COL.entryType] = normalizeEntryType_(body.entryType);

    sheet.getRange(rowNumber, 1, 1, row.length).setValues([row]);
    return { entryId: body.entryId };
  });
}

function deleteSleepEntry_(session, body) {
  return withLock_(function() {
    const sheet = getSleepSheet_(session.sheetName);
    sheet.deleteRow(requireEntryRow_(sheet, body.entryId));
    return { entryId: body.entryId };
  });
}

function requireEntryRow_(sheet, entryId) {
  const rowNumber = findEntryRowNumber_(sheet, entryId);
  if (!rowNumber) {
    throw apiError_("That entry no longer exists. Pull to refresh and try again.", "NOT_FOUND");
  }
  return rowNumber;
}

function findEntryRowNumber_(sheet, entryId) {
  const id = String(entryId || "").trim();
  const lastRow = sheet.getLastRow();
  if (!id || lastRow < 2) return null;

  const ids = sheet.getRange(2, COL.entryId + 1, lastRow - 1, 1).getValues();
  for (let index = 0; index < ids.length; index += 1) {
    if (String(ids[index][0] || "") === id) return index + 2;
  }
  return null;
}

function hasContent_(row) {
  return Boolean(row[COL.date] || row[COL.sleepStart] || row[COL.wakeTime]);
}

// ---------- Preferences ----------

// Goal, wake time and routines, stored as JSON per profile so they
// survive clearing the browser. Script Properties cap each value at ~9 KB,
// so the JSON is split across numbered chunks.
function getPrefs_(session) {
  const props = PropertiesService.getScriptProperties();
  const base = prefsKey_(session.profile);
  const count = Number(props.getProperty(base + ":chunks")) || 0;
  if (!count) return { prefs: null };

  let json = "";
  for (let index = 0; index < count; index += 1) {
    json += props.getProperty(base + ":" + index) || "";
  }
  return { prefs: JSON.parse(json) };
}

function savePrefs_(session, body) {
  const json = JSON.stringify(body.prefs || {});
  if (json.length > MAX_PREFS_CHARS) {
    throw apiError_("Your routines are too long to save. Remove a few items and try again.", "TOO_LARGE");
  }

  const props = PropertiesService.getScriptProperties();
  const base = prefsKey_(session.profile);
  const oldCount = Number(props.getProperty(base + ":chunks")) || 0;
  const values = {};
  let count = 0;

  for (let offset = 0; offset < json.length; offset += PREFS_CHUNK_CHARS) {
    values[base + ":" + count] = json.slice(offset, offset + PREFS_CHUNK_CHARS);
    count += 1;
  }
  values[base + ":chunks"] = String(count);
  props.setProperties(values);

  for (let index = count; index < oldCount; index += 1) {
    props.deleteProperty(base + ":" + index);
  }
  return {};
}

function prefsKey_(profile) {
  return "prefs:" + profile.toLowerCase();
}

// ---------- Sheets ----------

function findUser_(profile) {
  const values = getUsersSheet_().getDataRange().getValues();
  const target = profile.toLowerCase();

  for (let index = 1; index < values.length; index += 1) {
    const row = values[index];
    if (String(row[0] || "").toLowerCase() === target) {
      return {
        profile: String(row[0]),
        pinHash: String(row[1] || ""),
        salt: String(row[2] || ""),
        sheetName: String(row[3] || "")
      };
    }
  }

  return null;
}

function getUsersSheet_() {
  const spreadsheet = getSpreadsheet_();
  const sheet = spreadsheet.getSheetByName(USERS_SHEET_NAME) || spreadsheet.insertSheet(USERS_SHEET_NAME);
  ensureHeaders_(sheet, USER_HEADERS, []);
  return sheet;
}

function getSleepSheet_(sheetName) {
  const spreadsheet = getSpreadsheet_();
  const sheet = spreadsheet.getSheetByName(sheetName) || spreadsheet.insertSheet(sheetName);
  ensureHeaders_(sheet, SLEEP_HEADERS, TEXT_COLUMNS);
  return sheet;
}

function getSpreadsheet_() {
  return SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
}

// Fills in any missing header cells. Columns listed in textColumns are
// switched to plain-text format the first time their header is added.
function ensureHeaders_(sheet, headers, textColumns) {
  const width = Math.max(sheet.getLastColumn(), headers.length);
  const existing = sheet.getRange(1, 1, 1, width).getValues()[0];
  const isEmpty = existing.every(function(cell) { return cell === ""; });

  headers.forEach(function(header, index) {
    if (existing[index]) return;
    sheet.getRange(1, index + 1).setValue(header);
    if (textColumns.indexOf(index) !== -1) {
      sheet.getRange(1, index + 1, sheet.getMaxRows(), 1).setNumberFormat("@");
    }
  });

  if (isEmpty) sheet.setFrozenRows(1);
}

function uniqueSheetName_(baseName) {
  const spreadsheet = getSpreadsheet_();
  const safeBase = (String(baseName).replace(/[\[\]\*\/\\\?:]/g, "-").trim() || "Sleep Profile").slice(0, 90);
  let sheetName = safeBase;
  let counter = 2;

  while (spreadsheet.getSheetByName(sheetName)) {
    sheetName = safeBase + " " + counter;
    counter += 1;
  }

  return sheetName;
}

// ---------- Helpers ----------

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function apiError_(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function respond_(response) {
  response.apiVersion = API_VERSION;
  return ContentService
    .createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalizeProfile_(value) {
  const profile = String(value || "").trim();
  if (!profile) throw apiError_("Profile name is required.", "INVALID");
  if (profile.length > 32) throw apiError_("Profile name must be 32 characters or fewer.", "INVALID");
  return profile;
}

function normalizePin_(value) {
  const pin = String(value || "").trim();
  if (pin.length < 4) throw apiError_("PIN must be at least 4 digits.", "INVALID");
  return pin;
}

function normalizeEntryType_(value) {
  return String(value || "").toLowerCase() === "nap" ? "nap" : "sleep";
}

function hashPin_(pin, salt) {
  return sha256Hex_(salt + ":" + pin);
}

function sha256Hex_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value)
    .map(function(byte) {
      return ("0" + (byte < 0 ? byte + 256 : byte).toString(16)).slice(-2);
    })
    .join("");
}

function isDate_(value) {
  return Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value);
}

function formatSheetDate_(value) {
  return isDate_(value)
    ? Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd")
    : String(value || "");
}

function formatSheetTime_(value) {
  return isDate_(value)
    ? Utilities.formatDate(value, Session.getScriptTimeZone(), "HH:mm")
    : String(value || "");
}

function formatTimestamp_(value) {
  return isDate_(value) ? value.toISOString() : String(value || "");
}
