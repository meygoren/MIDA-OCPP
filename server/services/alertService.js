let sgMail = null;
if (process.env.SENDGRID_API_KEY) {
  sgMail = require('@sendgrid/mail');
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

// No-op (just logs) unless SENDGRID_API_KEY / ALERT_FROM_EMAIL are configured — keeps this
// safe to call from anywhere without needing SendGrid set up in dev.
async function sendEmail({ to, subject, text }) {
  const recipients = Array.isArray(to) ? to : [to];
  if (!recipients.length) return;

  if (!sgMail || !process.env.ALERT_FROM_EMAIL) {
    console.log(`[alertService] (not configured) would send "${subject}" to ${recipients.join(', ')}`);
    return;
  }

  await sgMail.send({
    to: recipients,
    from: process.env.ALERT_FROM_EMAIL,
    subject,
    text,
  });
}

async function sendOfflineAlert(charger) {
  await sendEmail({
    to: process.env.OFFLINE_ALERT_EMAIL,
    subject: `[Mida Power] Charger offline: ${charger.charger_id}`,
    text: `${charger.charger_id} (${charger.location_label || 'no location set'}) hasn't sent a heartbeat and is now marked offline.`,
  });
}

module.exports = { sendEmail, sendOfflineAlert };
