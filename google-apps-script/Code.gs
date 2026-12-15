/**
 * Aspire & Achieve Solutions: contact form handler
 * ------------------------------------------------
 * Receives website contact form submissions and:
 *   1. saves each one as a new row in this Google Sheet,
 *   2. emails a branded "new enquiry" notification to the client,
 *   3. (optional) sends the visitor a branded "we received your message" reply.
 *
 * Paste this whole file into Extensions > Apps Script of the Google Sheet.
 * See SETUP-GUIDE.md for step-by-step instructions.
 */

// ====================== SETTINGS: edit these if needed ======================
const NOTIFY_EMAIL    = 'jennifer.rodrigues96@gmail.com'; // who gets notified (comma-separate for more)
const SEND_AUTO_REPLY = true;                             // send the visitor a confirmation email?
const SHEET_NAME      = 'Enquiries';                      // tab where submissions are stored
const TIME_ZONE       = 'Asia/Kolkata';

const BUSINESS = {
  name:     'Aspire & Achieve Solutions',
  tagline:  'Career Guidance & Counselling',
  person:   'Jennifer Anthony Rodrigues',
  title:    'MA Clinical Psychologist & Forensic Psychologist',
  phone:    '+91 98193 19396',
  email:    'jennifer.rodrigues96@gmail.com',
  website:  '',  // e.g. 'https://aspire-achieve.netlify.app' (adds a link in the emails)
  logoUrl:  '',  // e.g. 'https://aspire-achieve.netlify.app/assets/logo.png' (shows the logo in the emails)
  privacyUrl: '', // e.g. 'https://aspire-achieve.netlify.app/privacy.html' (links the Privacy Notice in the auto-reply)
};
// ============================================================================

// 'Consent' is the last column so sheets created before it was added keep their Status dropdown in place.
const HEADERS = ['Timestamp', 'First Name', 'Last Name', 'Contact Number', 'Email', 'Message', 'Page', 'Status', 'Consent'];
const STATUS_COL = HEADERS.indexOf('Status') + 1;

/** Handles form POSTs from the website. */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = (e && e.parameter) || {};
    const clean = (v, max) => String(v || '').trim().slice(0, max);
    // Prefix values that start with = + - @ so Sheets never runs them as formulas.
    const safe = v => (/^[=+\-@]/.test(v) ? "'" + v : v);

    if (p.website) return json({ ok: true }); // honeypot: silently ignore bots

    const entry = {
      firstName: clean(p.firstName, 80),
      lastName:  clean(p.lastName, 80),
      phone:     clean(p.phone, 20),
      email:     clean(p.email, 120),
      message:   clean(p.message, 3000),
      page:      clean(p.page, 300),
      consent:   clean(p.consent, 10),
      consentVersion: clean(p.consentVersion, 60),
      received:  new Date(),
    };

    // Basic server-side checks (the website validates too).
    if (!entry.firstName || !entry.lastName || !entry.phone || !entry.message ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(entry.email)) {
      return json({ ok: false, error: 'Missing or invalid fields' });
    }
    // DPDP Act: only store data when the visitor ticked the consent box.
    if (entry.consent !== 'yes') return json({ ok: false, error: 'Consent not given' });

    const sheet = getSheet_();
    sheet.appendRow([
      entry.received,
      safe(entry.firstName), safe(entry.lastName), safe(entry.phone),
      safe(entry.email), safe(entry.message), entry.page, 'New',
      'Yes (' + safe(entry.consentVersion || 'unversioned') + ')',
    ]);
    entry.refNo = sheet.getLastRow() - 1;
    entry.sheetUrl = sheet.getParent().getUrl() + '#gid=' + sheet.getSheetId();
    entry.when = Utilities.formatDate(entry.received, TIME_ZONE, "EEE, d MMM yyyy 'at' h:mm a") + ' IST';

    sendNotification_(entry);
    if (SEND_AUTO_REPLY) {
      try { sendAutoReply_(entry); } catch (err) { console.error('Auto-reply failed', err); }
    }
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
  return json({ ok: true, message: BUSINESS.name + ' contact form endpoint is running.' });
}

// ----------------------------------------------------------------------------
// Emails
// ----------------------------------------------------------------------------

/** "New enquiry" email to the client. */
function sendNotification_(d) {
  const t = notificationEmail_(d);
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    replyTo: d.email,
    subject: t.subject,
    body: t.text,
    htmlBody: t.html,
    name: BUSINESS.name + ' Website',
  });
}

/** "We received your message" email to the visitor. */
function sendAutoReply_(d) {
  const t = autoReplyEmail_(d);
  MailApp.sendEmail({
    to: d.email,
    replyTo: BUSINESS.email,
    subject: t.subject,
    body: t.text,
    htmlBody: t.html,
    name: BUSINESS.name,
  });
}

function notificationEmail_(d) {
  const name = d.firstName + ' ' + d.lastName;
  const digits = d.phone.replace(/\D/g, '');
  const wa = digits.length === 10 ? '91' + digits : digits;
  const subject = 'New enquiry: ' + name + ' | ' + BUSINESS.name;

  const row = (label, value) =>
    '<tr><td style="padding:10px 0;border-bottom:1px solid #eeeadb;width:150px;color:#6b6a73;font-size:13px;text-transform:uppercase;letter-spacing:1px;vertical-align:top">' + label + '</td>' +
    '<td style="padding:10px 0;border-bottom:1px solid #eeeadb;color:#2b2a33;font-size:16px;font-weight:bold">' + value + '</td></tr>';

  const body =
    '<p style="margin:0 0 6px;color:#3f6f4c;font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase">New website enquiry</p>' +
    '<h1 style="margin:0 0 6px;font-family:Georgia,serif;font-size:28px;font-weight:normal;color:#2b2a33">' + esc_(name) + ' would like to get in touch</h1>' +
    '<p style="margin:0 0 24px;color:#6b6a73;font-size:14px">Received ' + esc_(d.when) + (d.refNo ? ' &middot; Enquiry #' + d.refNo : '') + '</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">' +
      row('Name', esc_(name)) +
      row('Contact number', '<a href="tel:' + esc_(d.phone.replace(/\s/g, '')) + '" style="color:#3f6f4c;text-decoration:none">' + esc_(d.phone) + '</a>') +
      row('Email', '<a href="mailto:' + esc_(d.email) + '" style="color:#3f6f4c;text-decoration:none">' + esc_(d.email) + '</a>') +
    '</table>' +
    '<p style="margin:24px 0 8px;color:#6b6a73;font-size:13px;text-transform:uppercase;letter-spacing:1px">Message</p>' +
    '<div style="background:#f6f4e9;border-left:4px solid #7fa07a;border-radius:6px;padding:16px 18px;color:#2b2a33;font-size:16px;line-height:1.6">' +
      esc_(d.message).replace(/\n/g, '<br>') + '</div>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px"><tr>' +
      button_('mailto:' + d.email + '?subject=' + encodeURIComponent('Re: Your enquiry with ' + BUSINESS.name), 'Reply by email', '#3f6f4c', '#ffffff') +
      '<td width="10"></td>' +
      button_('tel:' + d.phone.replace(/\s/g, ''), 'Call', '#ffffff', '#3f6f4c') +
      '<td width="10"></td>' +
      button_('https://wa.me/' + wa, 'WhatsApp', '#ffffff', '#3f6f4c') +
    '</tr></table>' +
    '<p style="margin:20px 0 0;font-size:14px;color:#6b6a73">Tip: just hit <b>Reply</b> to answer ' + esc_(d.firstName) + ' directly. ' +
      '<a href="' + esc_(d.sheetUrl) + '" style="color:#3f6f4c">Open all enquiries in Google Sheets &rarr;</a></p>';

  const text =
    'NEW WEBSITE ENQUIRY\n' +
    'Received ' + d.when + (d.refNo ? ' (Enquiry #' + d.refNo + ')' : '') + '\n\n' +
    'Name:           ' + name + '\n' +
    'Contact number: ' + d.phone + '\n' +
    'Email:          ' + d.email + '\n\n' +
    'Message:\n' + d.message + '\n\n' +
    'Reply to this email to answer ' + d.firstName + ' directly.\n' +
    'WhatsApp: https://wa.me/' + wa + '\n' +
    'All enquiries: ' + d.sheetUrl + '\n';

  return { subject: subject, html: layout_(body, 'New enquiry from ' + name + ': ' + d.message.slice(0, 80)), text: text };
}

function autoReplyEmail_(d) {
  const subject = 'Thank you for contacting ' + BUSINESS.name;
  const body =
    '<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:28px;font-weight:normal;color:#2b2a33">Thank you, ' + esc_(d.firstName) + '.</h1>' +
    '<p style="margin:0 0 14px;font-size:16px;line-height:1.65;color:#2b2a33">We\'ve received your message and will get back to you within <b>1–2 working days</b> to understand your needs and arrange a convenient time.</p>' +
    '<p style="margin:0 0 14px;font-size:16px;line-height:1.65;color:#2b2a33">Reaching out is an important first step, and everything you share with us is kept confidential.</p>' +
    '<p style="margin:24px 0 8px;color:#6b6a73;font-size:13px;text-transform:uppercase;letter-spacing:1px">Your message</p>' +
    '<div style="background:#f6f4e9;border-left:4px solid #7fa07a;border-radius:6px;padding:16px 18px;color:#2b2a33;font-size:15px;line-height:1.6">' +
      esc_(d.message).replace(/\n/g, '<br>') + '</div>' +
    '<p style="margin:24px 0 0;font-size:16px;line-height:1.65;color:#2b2a33">If you\'d like to speak sooner, call or WhatsApp us on ' +
      '<a href="tel:' + BUSINESS.phone.replace(/\s/g, '') + '" style="color:#3f6f4c;font-weight:bold;text-decoration:none">' + esc_(BUSINESS.phone) + '</a>.</p>' +
    '<p style="margin:24px 0 0;font-size:16px;line-height:1.5;color:#2b2a33">Warm regards,<br><b>' + esc_(BUSINESS.person) + '</b><br>' +
      '<span style="color:#6b6a73;font-size:14px">' + esc_(BUSINESS.title) + '<br>' + esc_(BUSINESS.name) + '</span></p>' +
    '<p style="margin:28px 0 0;padding:14px 16px;background:#fbf1ef;border-radius:6px;font-size:13px;line-height:1.5;color:#7a3e36">' +
      'If you are in crisis or need urgent help, please contact your local emergency services or the Tele-MANAS helpline at <b>14416</b> (24x7, free).</p>' +
    '<p style="margin:18px 0 0;font-size:12px;line-height:1.5;color:#6b6a73">' +
      'We use your details only to respond to your enquiry' +
      (BUSINESS.privacyUrl ? ', as described in our <a href="' + esc_(BUSINESS.privacyUrl) + '" style="color:#3f6f4c">Privacy Notice</a>' : '') + '. ' +
      'To withdraw your consent or have your data deleted, reply to this email with the subject "Data request".</p>';

  const text =
    'Thank you, ' + d.firstName + '.\n\n' +
    'We\'ve received your message and will get back to you within 1–2 working days to understand your needs and arrange a convenient time.\n\n' +
    'Reaching out is an important first step, and everything you share with us is kept confidential.\n\n' +
    'Your message:\n' + d.message + '\n\n' +
    'If you\'d like to speak sooner, call or WhatsApp us on ' + BUSINESS.phone + '.\n\n' +
    'Warm regards,\n' + BUSINESS.person + '\n' + BUSINESS.title + '\n' + BUSINESS.name + '\n\n' +
    'If you are in crisis or need urgent help, please contact your local emergency services or the Tele-MANAS helpline at 14416 (24x7, free).\n\n' +
    'We use your details only to respond to your enquiry' + (BUSINESS.privacyUrl ? ' (Privacy Notice: ' + BUSINESS.privacyUrl + ')' : '') + '. ' +
    'To withdraw your consent or have your data deleted, reply to this email with the subject "Data request".\n';

  return { subject: subject, html: layout_(body, 'We\'ve received your message and will be in touch soon.'), text: text };
}

/** Shared branded wrapper (table-based so it renders in Gmail, Outlook and phone mail apps). */
function layout_(inner, preheader) {
  const logo = BUSINESS.logoUrl
    ? '<img src="' + esc_(BUSINESS.logoUrl) + '" width="44" height="46" alt="" style="display:block;border:0">'
    : '<div style="width:44px;height:44px;border-radius:22px;background:#7fa07a;color:#ffffff;font-family:Georgia,serif;font-size:20px;line-height:44px;text-align:center">A</div>';
  const site = BUSINESS.website
    ? ' &middot; <a href="' + esc_(BUSINESS.website) + '" style="color:#c9d9cf">' + esc_(BUSINESS.website.replace(/^https?:\/\//, '')) + '</a>'
    : '';
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:#eeeadb">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + esc_(preheader) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eeeadb"><tr><td align="center" style="padding:28px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;font-family:Arial,Helvetica,sans-serif">' +
      // header
      '<tr><td style="background:#2b2a33;border-radius:12px 12px 0 0;padding:22px 28px">' +
        '<table role="presentation" cellpadding="0" cellspacing="0"><tr>' +
          '<td style="padding-right:14px;vertical-align:middle">' + logo + '</td>' +
          '<td style="vertical-align:middle"><div style="font-family:Georgia,serif;font-size:20px;letter-spacing:1px;color:#ffffff">ASPIRE &amp; ACHIEVE SOLUTIONS</div>' +
          '<div style="font-size:11px;letter-spacing:2px;color:#c9d9cf;text-transform:uppercase;margin-top:3px">' + esc_(BUSINESS.tagline) + '</div></td>' +
        '</tr></table></td></tr>' +
      // accent stripe
      '<tr><td style="font-size:0;line-height:0;height:6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' +
        '<td height="6" width="25%" style="background:#c9d9cf"></td><td height="6" width="25%" style="background:#7fa07a"></td>' +
        '<td height="6" width="50%" style="background:#3f6f4c"></td></tr></table></td></tr>' +
      // body
      '<tr><td style="background:#ffffff;padding:32px 28px 34px">' + inner + '</td></tr>' +
      // footer
      '<tr><td style="background:#2b2a33;border-radius:0 0 12px 12px;padding:20px 28px;color:#bdbbb1;font-size:12px;line-height:1.6">' +
        '<b style="color:#ffffff">' + esc_(BUSINESS.name) + '</b><br>' +
        '<a href="tel:' + BUSINESS.phone.replace(/\s/g, '') + '" style="color:#c9d9cf;text-decoration:none">' + esc_(BUSINESS.phone) + '</a> &middot; ' +
        '<a href="mailto:' + esc_(BUSINESS.email) + '" style="color:#c9d9cf;text-decoration:none">' + esc_(BUSINESS.email) + '</a>' + site +
      '</td></tr>' +
    '</table></td></tr></table></body></html>';
}

function button_(href, label, bg, fg) {
  return '<td style="border-radius:999px;background:' + bg + ';border:2px solid #3f6f4c">' +
    '<a href="' + esc_(href) + '" style="display:inline-block;padding:11px 20px;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;color:' + fg + ';text-decoration:none;border-radius:999px">' + label + '</a></td>';
}

function esc_(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ----------------------------------------------------------------------------
// Sheet helpers
// ----------------------------------------------------------------------------

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#c9d9cf');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 160);
    sheet.setColumnWidth(6, 420);
    // Status dropdown so the client can track follow-ups.
    const rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['New', 'Contacted', 'Booked', 'Closed'], true).build();
    sheet.getRange(2, STATUS_COL, 1000, 1).setDataValidation(rule);
  } else if (sheet.getRange(1, HEADERS.length).getValue() !== HEADERS[HEADERS.length - 1]) {
    // Sheet made by an older version of this script: add the new Consent header.
    sheet.getRange(1, HEADERS.length).setValue(HEADERS[HEADERS.length - 1])
      .setFontWeight('bold').setBackground('#c9d9cf');
  }
  return sheet;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Run this ONCE from the Apps Script editor (select "setup" and press Run).
 * It creates the header row, asks for permissions, and sends sample emails
 * (the notification, plus the visitor auto-reply if it is turned on) to NOTIFY_EMAIL.
 */
function setup() {
  const sheet = getSheet_();
  const sample = {
    firstName: 'Priya', lastName: 'Sharma (TEST)', phone: '+91 98765 43210', email: NOTIFY_EMAIL,
    message: 'This is a test enquiry. If you received this email, website notifications are working.',
    when: Utilities.formatDate(new Date(), TIME_ZONE, "EEE, d MMM yyyy 'at' h:mm a") + ' IST',
    refNo: 0, sheetUrl: sheet.getParent().getUrl(),
  };
  sendNotification_(sample);
  if (SEND_AUTO_REPLY) sendAutoReply_(sample);
}
