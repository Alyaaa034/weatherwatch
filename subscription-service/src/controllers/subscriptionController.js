const { logJson } = require("../logger");
const { pool } = require("../models/db");
const subService = require("../services/subscriptionService");

async function health(req, res) {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", service: "subscription-service", mysql: "connected", message: "Layanan aktif" });
  } catch (err) {
    logJson("ERROR", "Koneksi MySQL gagal", req.requestId, { error: err.message });
    res.status(503).json({ status: "error", service: "subscription-service", mysql: "disconnected", message: "Koneksi MySQL gagal" });
  }
}

async function getFavorites(req, res) {
  const rows = await subService.listFavorites(req.userId);
  res.json({ message: "Data favorit berhasil dimuat", data: rows });
}

async function createFavorite(req, res) {
  const cityInput = (req.body?.city || "").trim();
  if (!cityInput) {
    return res.status(400).json({ message: "Kota wajib diisi", errors: { city: "Kota wajib diisi" } });
  }

  try {
    const result = await subService.addFavorite(req.userId, cityInput, req.requestId);
    if (result.error) {
      const payload = { message: result.error.message };
      if (result.error.status === 404) payload.errors = { city: result.error.message };
      return res.status(result.error.status).json(payload);
    }
    logJson("INFO", "Favorit ditambahkan", req.requestId, { user_id: req.userId, city: result.city });
    res.status(201).json({ message: "Kota berhasil ditambahkan ke favorit", data: result });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Kota sudah ada di favorit", errors: { city: "Kota sudah ada di favorit" } });
    }
    res.status(500).json({ message: "Gagal menyimpan favorit" });
  }
}

async function deleteFavorite(req, res) {
  const affected = await subService.removeFavorite(req.params.id, req.userId);
  if (affected === 0) return res.status(404).json({ message: "Favorit tidak ditemukan" });
  logJson("INFO", "Favorit dihapus", req.requestId, { user_id: req.userId, favorite_id: req.params.id });
  res.json({ message: "Favorit berhasil dihapus" });
}

async function getSubscriptions(req, res) {
  const rows = await subService.listSubscriptions(req.userId);
  res.json({ message: "Data langganan berhasil dimuat", data: rows });
}

async function createSubscription(req, res) {
  const cityInput = (req.body?.city || "").trim();
  if (!cityInput) {
    return res.status(400).json({ message: "Kota wajib diisi", errors: { city: "Kota wajib diisi" } });
  }

  try {
    const result = await subService.addSubscription(req.userId, cityInput, req.requestId);
    if (result.error) {
      const payload = { message: result.error.message };
      if (result.error.status === 404) payload.errors = { city: result.error.message };
      return res.status(result.error.status).json(payload);
    }
    logJson("INFO", "Langganan ditambahkan", req.requestId, { user_id: req.userId, city: result.city });
    res.status(201).json({ message: "Berhasil berlangganan notifikasi kota", data: result });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Kota sudah di-subscribe", errors: { city: "Kota sudah di-subscribe" } });
    }
    res.status(500).json({ message: "Gagal menyimpan langganan" });
  }
}

async function deleteSubscription(req, res) {
  const affected = await subService.removeSubscription(req.params.id, req.userId);
  if (affected === 0) return res.status(404).json({ message: "Langganan tidak ditemukan" });
  logJson("INFO", "Langganan dihapus", req.requestId, { user_id: req.userId, subscription_id: req.params.id });
  res.json({ message: "Langganan berhasil dihapus" });
}

async function getNotifications(req, res) {
  const rows = await subService.listNotifications(req.userId);
  res.json({ message: "Data notifikasi berhasil dimuat", data: rows });
}

module.exports = {
  health,
  getFavorites,
  createFavorite,
  deleteFavorite,
  getSubscriptions,
  createSubscription,
  deleteSubscription,
  getNotifications,
};
