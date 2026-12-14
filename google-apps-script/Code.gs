/**
 * Aspire & Achieve Solutions: contact form handler
 * ------------------------------------------------
 * Receives website contact form submissions, saves each one as a new row
 * in this Google Sheet, and emails a notification to the client.
 *
 * Paste this whole file into Extensions > Apps Script of the Google Sheet.
 * See SETUP-GUIDE.md for step-by-step instructions.
 */

// ====== SETTINGS: edit these if needed ======
const NOTIFY_EMAIL = 'jennifer.rodrigues96@gmail.com'; // who gets notified (comma-separate for more)
const SHEET_NAME   = 'Enquiries';                      // tab where submissions are stored
const BUSINESS     = 'Aspire & Achieve Solutions';
// ============================================

const HEADERS = ['Timestamp', 'First Name', 'Last Name', 'Contact Number', 'Email', 'Message', 'Page'];

/** Handles form POSTs from the website. */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = (e && e.parameter) || {};
    const clean = (v, max) => String(v || '').trim().slice(0, max);
    // Prefix values that start with = + - @ so Sheets never runs them as formulas.
    const safe = v => (/^[=+\-@]/.test(v) ? "'" + v : v);

    const entry = {
      firstName: clean(p.firstName, 80),
      lastName:  clean(p.lastName, 80),
      phone:     clean(p.phone, 20),
      email:     clean(p.email, 120),
      message:   clean(p.message, 3000),
      page:      clean(p.page, 300),
    };

    // Basic server-side checks (the website validates too).
    if (!entry.firstName || !entry.lastName || !entry.phone || !entry.message ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(entry.email)) {
      return json({ ok: false, error: 'Missing or invalid fields' });
    }
    if (p.website) return json({ ok: true }); // honeypot: silently ignore bots

    const sheet = getSheet_();
    sheet.appendRow([
      new Date(),
      safe(entry.firstName), safe(entry.lastName), safe(entry.phone),
      safe(entry.email), safe(entry.message), entry.page,
    ]);

    sendNotification_(entry, sheet.getParent().getUrl());
    return json({ ok: true });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/** Lets you open the web app URL in a browser to confirm it is live. */
function doGet() {
  return json({ ok: true, message: BUSINESS + ' contact form endpoint is running.' });
}

function sendNotification_(d, sheetUrl) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const name = d.firstName + ' ' + d.lastName;
  const html =
    '<div style="font-family:Arial,sans-serif;font-size:15px;color:#2b2a33">' +
    '<h2 style="color:#3f6f4c;margin:0 0 12px">New website enquiry</h2>' +
    '<table cellpadding="6" style="border-collapse:collapse">' +
    '<tr><td><b>Name</b></td><td>' + esc(name) + '</td></tr>' +
    '<tr><td><b>Contact number</b></td><td><a href="tel:' + esc(d.phone) + '">' + esc(d.phone) + '</a></td></tr>' +
    '<tr><td><b>Email</b></td><td><a href="mailto:' + esc(d.email) + '">' + esc(d.email) + '</a></td></tr>' +
    '<tr><td valign="top"><b>Message</b></td><td>' + esc(d.message).replace(/\n/g, '<br>') + '</td></tr>' +
    '</table>' +
    '<p style="margin-top:16px"><a href="' + sheetUrl + '">Open all enquiries in Google Sheets</a></p>' +
    '<p style="color:#777;font-size:12px">Reply to this email to respond directly to ' + esc(d.firstName) + '.</p></div>';

  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    replyTo: d.email,
    subject: 'New enquiry from ' + name + ' | ' + BUSINESS,
    body: 'New website enquiry\n\nName: ' + name + '\nContact number: ' + d.phone +
          '\nEmail: ' + d.email + '\n\nMessage:\n' + d.message + '\n\nAll enquiries: ' + sheetUrl,
    htmlBody: html,
    name: BUSINESS + ' Website',
  });
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#c9d9cf');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(6, 400);
  }
  return sheet;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Run this ONCE from the Apps Script editor (select "setup" and press Run).
 * It creates the header row, asks for permissions, and sends a test email.
 */
function setup() {
  getSheet_();
  sendNotification_({
    firstName: 'Test', lastName: 'Enquiry', phone: '+91 00000 00000',
    email: NOTIFY_EMAIL, message: 'This is a test. If you received it, notifications are working.',
  }, SpreadsheetApp.getActiveSpreadsheet().getUrl());
}
