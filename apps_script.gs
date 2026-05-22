var SPREADSHEET_ID = "";

const USERS_SHEET_NAME = "Users";
const MAX_ENTRIES_TO_RETURN = 1200;

const USER_HEADERS = [
  "Profile",
  "PIN Hash",
  "Salt",
  "Sheet Name",
  "Created At"
];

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
  "Entry Type"
];

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const action = body.action || "";

    if (action === "createProfile") {
      return createProfile_(body);
    }

    if (action === "loginProfile") {
      return loginProfile_(body);
    }

    if (action === "addSleepEntry") {
      const user = requireUser_(body.profile, body.pin);
      const sheet = getSleepSheet_(user.sheetName);

      sheet.appendRow([
        body.date || "",
        body.sleepStart || "",
        body.wakeTime || "",
        Number(body.durationMinutes) || 0,
        body.durationText || "",
        body.quality || "",
        body.notes || "",
        body.createdAt || new Date().toISOString(),
        body.reflectionPrompt || "",
        body.reflection || "",
        normalizeEntryType_(body.entryType)
      ]);

      return jsonResponse_({
        success: true,
        message: "Sleep entry saved"
      });
    }

    throw new Error("Unknown action.");
  } catch (error) {
    return jsonResponse_({
      success: false,
      message: error.message
    });
  }
}

function doGet(e) {
  try {
    const action = e.parameter.action;

    if (action !== "getSleepEntries") {
      throw new Error("Unknown action.");
    }

    const user = requireUser_(e.parameter.profile, e.parameter.pin);
    const sheet = getSleepSheet_(user.sheetName);
    const values = sheet.getDataRange().getValues();
    const rows = values.slice(1);

    const entries = rows
      .filter(function(row) {
        return row[0] || row[1] || row[2];
      })
      .map(function(row) {
        return {
          date: formatSheetDate_(row[0]),
          sleepStart: formatSheetTime_(row[1]),
          wakeTime: formatSheetTime_(row[2]),
          durationMinutes: Number(row[3]) || 0,
          durationText: row[4] || "",
          quality: String(row[5] || "").toLowerCase(),
          notes: row[6] || "",
          createdAt: formatCreatedAt_(row[7]),
          reflectionPrompt: row[8] || "",
          reflection: row[9] || "",
          entryType: normalizeEntryType_(row[10])
        };
      })
      .reverse()
      .slice(0, MAX_ENTRIES_TO_RETURN);

    return jsonResponse_({
      success: true,
      entries: entries
    });
  } catch (error) {
    return jsonResponse_({
      success: false,
      message: error.message,
      entries: []
    });
  }
}

function createProfile_(body) {
  const profile = normalizeProfile_(body.profile);
  const pin = normalizePin_(body.pin);
  const usersSheet = getUsersSheet_();

  if (findUser_(profile)) {
    throw new Error("Profile already exists.");
  }

  const salt = Utilities.getUuid();
  const pinHash = hashPin_(pin, salt);
  const sheetName = uniqueSheetName_("Sleep - " + profile);
  const createdAt = new Date().toISOString();

  usersSheet.appendRow([
    profile,
    pinHash,
    salt,
    sheetName,
    createdAt
  ]);

  getSleepSheet_(sheetName);

  return jsonResponse_({
    success: true,
    message: "Profile created",
    profile: profile
  });
}

function loginProfile_(body) {
  const user = requireUser_(body.profile, body.pin);

  return jsonResponse_({
    success: true,
    message: "Logged in",
    profile: user.profile
  });
}

function requireUser_(profileValue, pinValue) {
  const profile = normalizeProfile_(profileValue);
  const pin = normalizePin_(pinValue);
  const user = findUser_(profile);

  if (!user) {
    throw new Error("Profile not found.");
  }

  if (hashPin_(pin, user.salt) !== user.pinHash) {
    throw new Error("Wrong PIN.");
  }

  return user;
}

function findUser_(profile) {
  const usersSheet = getUsersSheet_();
  const values = usersSheet.getDataRange().getValues();
  const targetProfile = profile.toLowerCase();

  for (let index = 1; index < values.length; index += 1) {
    const row = values[index];
    const rowProfile = String(row[0] || "");

    if (rowProfile.toLowerCase() === targetProfile) {
      return {
        profile: rowProfile,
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
  let sheet = spreadsheet.getSheetByName(USERS_SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(USERS_SHEET_NAME);
  }

  ensureHeaders_(sheet, USER_HEADERS);
  return sheet;
}

function getSleepSheet_(sheetName) {
  const spreadsheet = getSpreadsheet_();
  let sheet = spreadsheet.getSheetByName(sheetName);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
  }

  ensureHeaders_(sheet, SLEEP_HEADERS);
  return sheet;
}

function getSpreadsheet_() {
  return SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
}

function ensureHeaders_(sheet, headers) {
  const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  const hasHeaders = firstRow.some(function(cell) {
    return cell !== "";
  });

  if (!hasHeaders) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    return;
  }

  const existingHeaders = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), headers.length)).getValues()[0];

  headers.forEach(function(header, index) {
    if (!existingHeaders[index]) {
      sheet.getRange(1, index + 1).setValue(header);
      return;
    }

    if (header === "Entry Type" && existingHeaders[index] === "Night Stretch") {
      sheet.getRange(1, index + 1).setValue(header);
    }
  });
}

function normalizeProfile_(value) {
  const profile = String(value || "").trim();

  if (!profile) {
    throw new Error("Profile name is required.");
  }

  if (profile.length > 32) {
    throw new Error("Profile name must be 32 characters or fewer.");
  }

  return profile;
}

function normalizePin_(value) {
  const pin = String(value || "").trim();

  if (pin.length < 4) {
    throw new Error("PIN must be at least 4 digits.");
  }

  return pin;
}

function normalizeEntryType_(value) {
  return String(value || "").toLowerCase() === "nap" ? "nap" : "sleep";
}

function hashPin_(pin, salt) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ":" + pin
  );

  return bytes.map(function(byte) {
    const value = byte < 0 ? byte + 256 : byte;
    return ("0" + value.toString(16)).slice(-2);
  }).join("");
}

function uniqueSheetName_(baseName) {
  const spreadsheet = getSpreadsheet_();
  const safeBase = sanitizeSheetName_(baseName).slice(0, 90);
  let sheetName = safeBase;
  let counter = 2;

  while (spreadsheet.getSheetByName(sheetName)) {
    sheetName = `${safeBase} ${counter}`;
    counter += 1;
  }

  return sheetName;
}

function sanitizeSheetName_(value) {
  return String(value || "Sleep Profile")
    .replace(/[\[\]\*\/\\\?:]/g, "-")
    .trim() || "Sleep Profile";
}

function jsonResponse_(response) {
  return ContentService
    .createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

function formatSheetDate_(value) {
  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value)) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(value || "");
}

function formatSheetTime_(value) {
  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value)) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "HH:mm");
  }
  return String(value || "");
}

function formatCreatedAt_(value) {
  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value)) {
    return value.toISOString();
  }
  return String(value || "");
}
