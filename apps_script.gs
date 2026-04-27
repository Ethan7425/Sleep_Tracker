var SPREADSHEET_ID = "";
const SHEET_NAME = "Sleep Log";
const MAX_ENTRIES_TO_RETURN = 1200;
const HEADERS = [
  "Date",
  "Sleep Start",
  "Wake Time",
  "Duration Minutes",
  "Duration Text",
  "Quality",
  "Notes",
  "Created At"
];

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");

    if (body.action !== "addSleepEntry") {
      throw new Error("Unknown action.");
    }

    const sheet = getSleepSheet_();
    sheet.appendRow([
      body.date || "",
      body.sleepStart || "",
      body.wakeTime || "",
      Number(body.durationMinutes) || 0,
      body.durationText || "",
      body.quality || "",
      body.notes || "",
      body.createdAt || new Date().toISOString()
    ]);

    return jsonResponse_({
      success: true,
      message: "Sleep entry saved"
    });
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

    const sheet = getSleepSheet_();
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
          createdAt: formatCreatedAt_(row[7])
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

function getSleepSheet_() {
  const spreadsheet = SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }

  const firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  const hasHeaders = firstRow.some(function(cell) {
    return cell !== "";
  });

  if (!hasHeaders) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
  }

  return sheet;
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
