const nodemailer = require('nodemailer');

function isMailConfigured() {
  return Boolean(process.env.MAIL_HOST && process.env.MAIL_FROM);
}

async function sendPasswordResetEmail(email, resetUrl) {
  if (!isMailConfigured()) return false;
  const port = Number(process.env.MAIL_PORT || 25);
  const transport = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port,
    secure: port === 465,
    ...(process.env.MAIL_USER && process.env.MAIL_PASS
      ? { auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS } }
      : {})
  });
  await transport.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: 'Atur ulang password SCAP',
    text: `Gunakan tautan berikut untuk mengatur ulang password SCAP. Tautan berlaku 30 menit: ${resetUrl}`,
    html: `<p>Gunakan tautan berikut untuk mengatur ulang password SCAP. Tautan berlaku 30 menit.</p><p><a href="${resetUrl}">Atur ulang password</a></p>`
  });
  return true;
}

module.exports = { isMailConfigured, sendPasswordResetEmail };
