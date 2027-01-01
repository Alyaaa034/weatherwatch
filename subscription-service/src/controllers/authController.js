const { logJson } = require("../logger");
const { validatePassword } = require("../passwordValidator");
const {
  registerUser,
  loginUser,
  resendVerification,
  verifyAccount,
} = require("../services/authService");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function register(req, res) {
  const name = (req.body?.name || "").trim();
  const email = (req.body?.email || "").trim().toLowerCase();
  const password = req.body?.password || "";

  const errors = {};
  if (!name) errors.name = "Nama wajib diisi";
  if (!email) errors.email = "Email wajib diisi";
  else if (!EMAIL_RE.test(email)) errors.email = "Format email tidak valid";
  const pwErr = validatePassword(password, "Password");
  if (pwErr) errors.password = pwErr;

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: "Periksa kembali data yang dimasukkan", errors });
  }

  try {
    const user = await registerUser(name, email, password);
    logJson("INFO", "User baru terdaftar, email verifikasi dikirim", req.requestId, { user_id: user.id });
    res.status(201).json({ message: "Registrasi berhasil. Silakan cek email untuk verifikasi akun.", user });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Email sudah digunakan", errors: { email: "Email sudah digunakan" } });
    }
    logJson("ERROR", "Gagal register", req.requestId, { error: err.message });
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
}

async function login(req, res) {
  const email = (req.body?.email || "").trim().toLowerCase();
  const password = req.body?.password || "";

  const errors = {};
  if (!email) errors.email = "Email wajib diisi";
  if (!password) errors.password = "Password wajib diisi";

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: "Periksa kembali data yang dimasukkan", errors });
  }

  try {
    const result = await loginUser(email, password);
    if (result.error) {
      logJson("WARN", result.error.message, req.requestId, { email });
      return res.status(result.error.status).json({ message: result.error.message });
    }
    logJson("INFO", "Login berhasil", req.requestId, { user_id: result.user.id });
    res.json({ message: "Login berhasil", ...result });
  } catch (err) {
    logJson("ERROR", "Gagal login", req.requestId, { error: err.message });
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
}

async function verify(req, res) {
  try {
    const token = (req.query?.token || "").trim();
    const ok = token ? await verifyAccount(token) : false;

    if (!ok) {
      return res.status(400).send(
        "<!doctype html><html lang='id'><body style='font-family:sans-serif;padding:40px;text-align:center'><h2>Verifikasi Gagal</h2><p>Link verifikasi tidak valid atau sudah kedaluwarsa.</p></body></html>"
      );
    }
    logJson("INFO", "Akun berhasil diverifikasi", req.requestId);
    res.status(200).send(
      "<!doctype html><html lang='id'><body style='font-family:sans-serif;padding:40px;text-align:center'><h2>Email Terverifikasi</h2><p>Akun WeatherWatch Anda sudah aktif. Silakan kembali ke aplikasi untuk login.</p></body></html>"
    );
  } catch (err) {
    logJson("ERROR", "Gagal verifikasi email", req.requestId, { error: err.message });
    res.status(500).send(
      "<!doctype html><html lang='id'><body style='font-family:sans-serif;padding:40px;text-align:center'><h2>Terjadi Kesalahan</h2><p>Verifikasi sedang bermasalah, coba lagi nanti.</p></body></html>"
    );
  }
}

async function resend(req, res) {
  const email = (req.body?.email || "").trim().toLowerCase();
  if (!email || !EMAIL_RE.test(email)) {
    return res.status(400).json({ message: "Format email tidak valid", errors: { email: "Format email tidak valid" } });
  }

  try {
    const result = await resendVerification(email);
    if (result.error) return res.status(result.error.status).json({ message: result.error.message });
    logJson("INFO", "Email verifikasi dikirim ulang", req.requestId, { email });
    res.json({ message: "Link verifikasi telah dikirim ulang ke email Anda" });
  } catch (err) {
    logJson("ERROR", "Gagal kirim ulang email verifikasi", req.requestId, { error: err.message });
    res.status(500).json({ message: "Gagal mengirim email verifikasi" });
  }
}

module.exports = { register, login, verify, resend };
