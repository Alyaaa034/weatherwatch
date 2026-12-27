const { logJson } = require("../logger");
const { registerUser, loginUser } = require("../services/authService");

async function register(req, res) {
  const name = (req.body?.name || "").trim();
  const email = (req.body?.email || "").trim().toLowerCase();
  const password = req.body?.password || "";

  if (!name || !email || !password) {
    return res.status(400).json({ error: "name, email, dan password wajib diisi" });
  }

  try {
    const user = await registerUser(name, email, password);
    logJson("INFO", "User baru terdaftar", req.requestId, { user_id: user.id });
    res.status(201).json(user);
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Email sudah terdaftar" });
    }
    logJson("ERROR", "Gagal register", req.requestId, { error: err.message });
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
}

async function login(req, res) {
  const email = (req.body?.email || "").trim().toLowerCase();
  const password = req.body?.password || "";

  if (!email || !password) {
    return res.status(400).json({ error: "email dan password wajib diisi" });
  }

  try {
    const result = await loginUser(email, password);
    if (!result) {
      logJson("WARN", "Login gagal", req.requestId, { email });
      return res.status(401).json({ error: "Email atau password salah" });
    }
    logJson("INFO", "Login berhasil", req.requestId, { user_id: result.user.id });
    res.json(result);
  } catch (err) {
    logJson("ERROR", "Gagal login", req.requestId, { error: err.message });
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
}

module.exports = { register, login };
