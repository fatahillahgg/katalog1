/**
 * RSVP backend for the wedding invitation site, powered by Google Sheets.
 *
 * SETUP:
 * 1. Go to https://sheets.google.com and create a new blank spreadsheet
 *    (e.g. name it "RSVP Rara & Bagas").
 * 2. In the sheet, open Extensions > Apps Script.
 * 3. Delete any placeholder code in Code.gs and paste this entire file in its place.
 * 4. Click Deploy > New deployment.
 *    - Select type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Click Deploy, authorize the permissions it asks for (it's your own script).
 * 6. Copy the "Web app URL" it gives you — it looks like:
 *    https://script.google.com/macros/s/XXXXXXXX/exec
 * 7. Paste that URL as RSVP_ENDPOINT in app.js.
 *
 * A "RSVP" sheet tab is created automatically the first time someone submits.
 * Every response becomes a row: Timestamp | Nama | Kehadiran | Jumlah Tamu | Ucapan.
 */

const SHEET_NAME = "RSVP";
const MAX_WISHES_RETURNED = 20;

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["Timestamp", "Nama", "Kehadiran", "Jumlah Tamu", "Ucapan"]);
  }
  return sheet;
}

function jsonOutput_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet(e) {
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return jsonOutput_({ wishes: [] });
  }

  const numRows = Math.min(lastRow - 1, MAX_WISHES_RETURNED);
  const startRow = lastRow - numRows + 1;
  const rows = sheet.getRange(startRow, 1, numRows, 5).getValues();

  const wishes = rows
    .map((r) => {
      const attend = String(r[2] || "");
      const guests = r[3];
      const status = attend === "Hadir" && guests ? attend + " · " + guests + " orang" : attend;
      return { name: String(r[1] || ""), status: status, msg: String(r[4] || "") };
    })
    .reverse();

  return jsonOutput_({ wishes: wishes });
}

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const name = String(data.name || "").slice(0, 120);
  const attend = data.attend === "hadir" ? "Hadir" : "Tidak Hadir";
  const guests = data.attend === "hadir" ? Number(data.guests) || 1 : "";
  const msg = String(data.msg || "").slice(0, 500);

  if (!name) {
    return jsonOutput_({ ok: false, error: "name required" });
  }

  getSheet_().appendRow([new Date(), name, attend, guests, msg]);
  return jsonOutput_({ ok: true });
}
