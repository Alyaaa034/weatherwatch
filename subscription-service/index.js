require("dotenv").config();
const crypto = require("crypto");
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool, initDb } = require("./db");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || process.env.SUBSCRIPTION_SERVICE_PORT || 3002;
const JWT_SECRET = process.env.JWT_SECRET;
const WEATHER_URL = process.env.WEATHER_SERVICE_URL || "http://localhost:3001";

function logJson(level, message, requestId = "-", extra = {}) {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      service: "subscription-service",
      request_id: requestId,
      message,
      ...extra,
    })
  );
}

app.use((req, res, next) => {
  req.requestId = req.header("X-Request-ID") || crypto.randomBytes(4).toString("hex");
  next();
});

function requireUser(req, res, next) {
  const userId = Number(req.header("X-User-Id"));
  if (!userId || !Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ error: "Header X-User-Id tidak valid atau tidak ada" });
  }
  req.userId = userId;
  next();
}

async function resolveCity(city, requestId) {
  try {
    const res = await fetch(`${WEATHER_URL}/weather?city=${encodeURIComponent(city)}`, {
      headers: { "X-Request-ID": requestId },
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 404) return { error: { status: 404, message: `Kota '${city}' tidak ditemukan` } };
    if (!res.ok) return { error: { status: 503, message: "weather-service sedang bermasalah" } };
    const data = await res.json();
    return { cityName: data?.location?.name || city };
  } catch (err) {
    logJson("ERROR", "Gagal menghubungi weather-service", requestId, { error: err.message });
    return { error: { status: 503, message: "weather-service tidak dapat dihubungi" } };
  }
}

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", service: "subscription-service", mysql: "connected" });
  } catch (err) {
    logJson("ERROR", "Koneksi MySQL gagal", req.requestId, { error: err.message });
    res.status(503).json({ status: "error", service: "subscription-service", mysql: "disconnected" });
  }
});

app.post("/auth/register", async (req, res) => {
  const name = (req.body?.name || "").trim();
  const email = (req.body?.email || "").trim().toLowerCase();
  const password = req.body?.password || "";

  if (!name || !email || !password) {
    return res.status(400).json({ error: "name, email, dan password wajib diisi" });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, hash]
    );
    logJson("INFO", "User baru terdaftar", req.requestId, { user_id: result.insertId });
    res.status(201).json({ id: result.insertId, name, email });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Email sudah terdaftar" });
    }
    logJson("ERROR", "Gagal register", req.requestId, { error: err.message });
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

app.post("/auth/login", async (req, res) => {
  const email = (req.body?.email || "").trim().toLowerCase();
  const password = req.body?.password || "";

  if (!email || !password) {
    return res.status(400).json({ error: "email dan password wajib diisi" });
  }

  try {
    const [rows] = await pool.query("SELECT id, name, email, password_hash FROM users WHERE email = ?", [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      logJson("WARN", "Login gagal", req.requestId, { email });
      return res.status(401).json({ error: "Email atau password salah" });
    }

    const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: "24h" });
    logJson("INFO", "Login berhasil", req.requestId, { user_id: user.id });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    logJson("ERROR", "Gagal login", req.requestId, { error: err.message });
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// Favorites
app.get("/favorites", requireUser, async (req, res) => {
  const [rows] = await pool.query("SELECT id, city, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC", [req.userId]);
  res.json(rows);
});

app.post("/favorites", requireUser, async (req, res) => {
  const cityInput = (req.body?.city || "").trim();
  if (!cityInput) return res.status(400).json({ error: "Field 'city' wajib diisi" });

  const resolved = await resolveCity(cityInput, req.requestId);
  if (resolved.error) return res.status(resolved.error.status).json({ error: resolved.error.message });

  try {
    const [result] = await pool.query("INSERT INTO favorites (user_id, city) VALUES (?, ?)", [req.userId, resolved.cityName]);
    logJson("INFO", "Favorit ditambahkan", req.requestId, { user_id: req.userId, city: resolved.cityName });
    res.status(201).json({ id: result.insertId, city: resolved.cityName });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Kota sudah ada di favorit" });
    res.status(500).json({ error: "Gagal menyimpan favorit" });
  }
});

app.delete("/favorites/:id", requireUser, async (req, res) => {
  const [result] = await pool.query("DELETE FROM favorites WHERE id = ? AND user_id = ?", [req.params.id, req.userId]);
  if (result.affectedRows === 0) return res.status(404).json({ error: "Favorit tidak ditemukan" });
  logJson("INFO", "Favorit dihapus", req.requestId, { user_id: req.userId, favorite_id: req.params.id });
  res.json({ message: "Favorit dihapus" });
});

// Subscriptions
app.get("/subscriptions", requireUser, async (req, res) => {
  const [rows] = await pool.query("SELECT id, city, created_at FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC", [req.userId]);
  res.json(rows);
});

app.post("/subscriptions", requireUser, async (req, res) => {
  const cityInput = (req.body?.city || "").trim();
  if (!cityInput) return res.status(400).json({ error: "Field 'city' wajib diisi" });

  const resolved = await resolveCity(cityInput, req.requestId);
  if (resolved.error) return res.status(resolved.error.status).json({ error: resolved.error.message });

  try {
    const [result] = await pool.query("INSERT INTO subscriptions (user_id, city) VALUES (?, ?)", [req.userId, resolved.cityName]);
    logJson("INFO", "Langganan ditambahkan", req.requestId, { user_id: req.userId, city: resolved.cityName });
    res.status(201).json({ id: result.insertId, city: resolved.cityName });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Kota sudah di-subscribe" });
    res.status(500).json({ error: "Gagal menyimpan langganan" });
  }
});

app.delete("/subscriptions/:id", requireUser, async (req, res) => {
  const [result] = await pool.query("DELETE FROM subscriptions WHERE id = ? AND user_id = ?", [req.params.id, req.userId]);
  if (result.affectedRows === 0) return res.status(404).json({ error: "Langganan tidak ditemukan" });
  logJson("INFO", "Langganan dihapus", req.requestId, { user_id: req.userId, subscription_id: req.params.id });
  res.json({ message: "Langganan dihapus" });
});

// Notifications
app.get("/notifications", requireUser, async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, city, message, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC",
    [req.userId]
  );
  res.json(rows);
});

initDb()
  .then(() => {
    app.listen(PORT, () => logJson("INFO", `Subscription service berjalan di port ${PORT}`));
  })
  .catch((err) => {
    logJson("ERROR", "Gagal inisialisasi database", "-", { error: err.message });
    process.exit(1);
  });
