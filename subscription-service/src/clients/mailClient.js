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

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function sendVerificationEmail(toEmail, name, token) {
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const link = `${appUrl}/api/auth/verify?token=${token}`;
  const safeName = escapeHtml(name);
  const transporter = createTransporter();

  const text = [
    `Halo ${name},`,
    "",
    "Terima kasih sudah mendaftar di WeatherWatch. Klik tombol di bawah untuk mengaktifkan akunmu.",
    `Verifikasi Akun: ${link}`,
    "",
    "Link ini berlaku selama 24 jam. Kalau tombol tidak bisa diklik, salin link berikut ke browser:",
    link,
    "",
    "Kalau kamu tidak merasa mendaftar, abaikan email ini.",
  ].join("\n");

  const html = `
  <div style="background:#E6F2FF;padding:32px 16px;font-family:Arial,sans-serif;color:#0F1E3D;">
    <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border-radius:16px;padding:28px;border:1px solid #C7DAF2;">
      <h2 style="margin:0 0 16px;color:#175CD3;">WeatherWatch</h2>
      <p style="margin:0 0 12px;">Halo ${safeName},</p>
      <p style="margin:0 0 20px;line-height:1.5;">Terima kasih sudah mendaftar di WeatherWatch. Klik tombol di bawah untuk mengaktifkan akunmu.</p>
      <p style="margin:0 0 24px;text-align:center;">
        <a href="${link}" style="display:inline-block;background:#175CD3;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:10px;">Verifikasi Akun</a>
      </p>
      <p style="margin:0 0 8px;font-size:13px;color:#3D4F70;">Link ini berlaku selama 24 jam. Kalau tombol tidak bisa diklik, salin link berikut ke browser:</p>
      <p style="margin:0 0 20px;font-size:12px;word-break:break-all;color:#175CD3;">${link}</p>
      <p style="margin:0;font-size:12px;color:#647899;">Kalau kamu tidak merasa mendaftar, abaikan email ini.</p>
    </div>
  </div>`;

  await transporter.sendMail({
    from: process.env.SMTP_USER || "noreply@weatherwatch.local",
    to: toEmail,
    subject: "Verifikasi Akun WeatherWatch",
    text,
    html,
  });
}

module.exports = { sendVerificationEmail };
