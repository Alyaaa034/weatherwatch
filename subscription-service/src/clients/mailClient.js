const nodemailer = require("nodemailer");

function createTransporter() {
  if (process.env.SMTP_USER) {
    return nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return nodemailer.createTransport({
    host: process.env.MAILPIT_HOST || "mailpit",
    port: Number(process.env.MAILPIT_PORT || 1025),
    secure: false,
  });
}

async function sendVerificationEmail(toEmail, name, token) {
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const link = `${appUrl}/api/auth/verify?token=${token}`;
  const transporter = createTransporter();

  await transporter.sendMail({
    from: process.env.SMTP_USER || "noreply@weatherwatch.local",
    to: toEmail,
    subject: "Verifikasi Akun WeatherWatch",
    html: `<p>Halo ${name},</p><p>Klik link berikut untuk mengaktifkan akun WeatherWatch Anda (berlaku 24 jam):</p><p><a href="${link}">${link}</a></p>`,
  });
}

module.exports = { sendVerificationEmail };
