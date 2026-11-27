/**
 * Dilshan & Madushika – Wedding Invitation backend
 *
 * Saves RSVPs and Wishes from the website into Google Sheets:
 *   https://docs.google.com/spreadsheets/d/1skt5dko5w_f-VbxJqfOEA5ds043byZnHFX5n8rVNrXw/edit
 *
 * Two tabs are created automatically (with headers) on the first submission:
 *   - "RSVP"   : Submitted At | Name | Attendance | Guest Count | Source
 *                (Guest Count is 1–10, or 0 when not attending;
 *                 Source is "Bride Side" for the main link, "Groom Side" for /invitation)
 *   - "Wishes" : Submitted At | Name | Message
 *
 * SETUP
 *   1. Open the spreadsheet → Extensions → Apps Script.
 *   2. Delete everything in Code.gs and paste this whole file. Save.
 *   3. Run the `setup` function once (select it in the toolbar → Run) and
 *      approve the permissions. This creates both tabs.
 *   4. Deploy → New deployment → type "Web app"
 *        Execute as:      Me
 *        Who has access:  Anyone
 *      → Deploy, then copy the Web app URL (ends with /exec).
 *   5. Paste that URL into src/config.ts (SHEETS_ENDPOINT) and redeploy the site.
 *
 * When you change this script later: Deploy → Manage deployments → Edit (pencil)
 * → Version: "New version" → Deploy. That keeps the same /exec URL.
 */

const SPREADSHEET_ID = '1skt5dko5w_f-VbxJqfOEA5ds043byZnHFX5n8rVNrXw';
const TIMEZONE = 'Asia/Colombo';

const SHEETS = {
  rsvp: {
    name: 'RSVP',
    headers: ['Submitted At', 'Name', 'Attendance', 'Guest Count', 'Source'],
  },
  wish: {
    name: 'Wishes',
    headers: ['Submitted At', 'Name', 'Message'],
  },
};

/** Receives form submissions from the website. */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000); // avoid two guests writing to the same row at once

  try {
    const data = parseBody_(e);
    const type = detectType_(data);
    const sheet = getSheet_(type);
    const submittedAt = formatDate_(data.submittedAt);
    const name = clean_(data.name);

    if (!name) return json_({ ok: false, error: 'Name is required' });

    if (type === 'wish') {
      const message = clean_(data.message);
      if (!message) return json_({ ok: false, error: 'Message is required' });
      sheet.appendRow([submittedAt, name, message]);
    } else {
      const attendance = String(data.attendance).toLowerCase() === 'no' ? 'Not Attending' : 'Attending';
      const count = attendance === 'Attending' ? guestCount_(data.guestCount || data.count) : 0;
      sheet.appendRow([submittedAt, name, attendance, count, sourceLabel_(data.source)]);
    }

    return json_({ ok: true, type: type });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/** Visiting the /exec URL in a browser shows this – handy to check it is live. */
function doGet() {
  return json_({ ok: true, message: 'Dilshan & Madushika wedding endpoint is running.' });
}

/** Run once from the editor to create the tabs and authorise the script. */
function setup() {
  getSheet_('rsvp');
  getSheet_('wish');
}

// ---------- helpers ----------

function parseBody_(e) {
  if (e && e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (_) {
      // fall through to form-encoded parameters
    }
  }
  return (e && e.parameter) || {};
}

function detectType_(data) {
  const t = String(data.type || '').toLowerCase();
  if (t === 'wish' || t === 'wishes') return 'wish';
  if (t === 'rsvp') return 'rsvp';
  return data.message ? 'wish' : 'rsvp';
}

function getSheet_(type) {
  const cfg = SHEETS[type];
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(cfg.name);
  if (!sheet) sheet = ss.insertSheet(cfg.name);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(cfg.headers);
    sheet.getRange(1, 1, 1, cfg.headers.length)
      .setFontWeight('bold')
      .setBackground('#F7E7CE')
      .setFontColor('#3D2B1F');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 170);
    sheet.setColumnWidth(2, 220);
    if (type === 'wish') sheet.setColumnWidth(3, 450);
  }
  return sheet;
}

/** Guest count from the RSVP form: a whole number from 1 to 10 (defaults to 1). */
function guestCount_(value) {
  const n = Math.round(Number(value));
  if (!isFinite(n) || n < 1) return 1;
  return Math.min(n, 10);
}

/** Which link the guest used: main site = Bride Side, /invitation = Groom Side. */
function sourceLabel_(value) {
  const v = String(value || '').toLowerCase();
  if (v === 'groom' || v === 'groom_side') return 'Groom Side';
  if (v === 'bride' || v === 'bride_side') return 'Bride Side';
  if (v === 'confirm_page') return 'Confirm Page';
  return clean_(value) || 'Invitation';
}

function formatDate_(value) {
  const d = value ? new Date(value) : new Date();
  const date = isNaN(d.getTime()) ? new Date() : d;
  return Utilities.formatDate(date, TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

/** Trims text and blocks spreadsheet formula injection (=, +, -, @). */
function clean_(value) {
  const s = String(value == null ? '' : value).trim().slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
