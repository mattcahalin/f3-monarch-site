/**
 * Monarch Site Health email relay (Google Apps Script web app).
 *
 * Runs inside the monarch.stl.f3@gmail.com Google account, so it sends mail as that
 * account without any password. The daily GitHub Actions health check POSTs its report
 * here along with a shared token; this script checks the token and emails the report.
 *
 * It can only email TO (below), so even someone who found the web app URL could not
 * use it to send mail anywhere else, and without the token it sends nothing at all.
 *
 * Setup steps are in tools/healthcheck/README.md.
 */

const TO = 'monarch.stl.f3@gmail.com';
const SENDER_NAME = 'Monarch Site Monitor';

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const token = PropertiesService.getScriptProperties().getProperty('RELAY_TOKEN');
    if (!token || body.token !== token) return reply_({ ok: false, error: 'bad token' });
    if (!body.subject || !body.html) return reply_({ ok: false, error: 'missing subject or html' });
    MailApp.sendEmail({
      to: TO,
      subject: String(body.subject).slice(0, 250),
      htmlBody: String(body.html),
      name: SENDER_NAME,
    });
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: String(err) });
  }
}

// A browser visit to the web app URL just shows this.
function doGet() {
  return reply_({ ok: true, service: 'Monarch Site Health relay' });
}

/**
 * Run once from the editor (Run ▶ makeToken). Creates the shared token, saves it in
 * this script's properties, and prints it in the Execution log. Copy it from the log
 * into the GitHub secret HEALTHCHECK_RELAY_TOKEN. Running it again replaces the token,
 * so update the GitHub secret too if you do.
 */
function makeToken() {
  const token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('RELAY_TOKEN', token);
  Logger.log('RELAY_TOKEN (copy into GitHub secret HEALTHCHECK_RELAY_TOKEN): ' + token);
}

// Optional: Run ▶ testEmail to confirm the account can send mail.
function testEmail() {
  MailApp.sendEmail({ to: TO, subject: '🟢 Monarch Site Health: relay test', htmlBody: 'The relay can send email.', name: SENDER_NAME });
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
