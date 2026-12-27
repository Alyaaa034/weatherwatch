const { logJson } = require("../logger");
const { pool } = require("../models/db");
const subService = require("../services/subscriptionService");

async function health(req, res) {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", service: "subscription-service", mysql: "connected" });
  } catch (err) {
    logJson("ERROR", "Koneksi MySQL gagal", req.requestId, { error: err.message });
    res.status(503).json({ status: "error", service: "subscription-service", mysql: "disconnected" });
  }
}

async function getFavorites(req, res) {
  res.json(await subService.listFavorites(req.userId));
}

async function createFavorite(req, res) {
  const cityInput = (req.body?.city || "").trim();
  if (!cityInput) return res.status(400).json({ error: "Field 'city' wajib diisi" });

  try {
    const result = await subService.addFavorite(req.userId, cityInput, req.requestId);
    if (result.error) return res.status(result.error.status).json({ error: result.error.message });
    logJson("INFO", "Favorit ditambahkan", req.requestId, { user_id: req.userId, city: result.city });
    res.status(201).json(result);
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Kota sudah ada di favorit" });
    res.status(500).json({ error: "Gagal menyimpan favorit" });
  }
}

async function deleteFavorite(req, res) {
  const affected = await subService.removeFavorite(req.params.id, req.userId);
  if (affected === 0) return res.status(404).json({ error: "Favorit tidak ditemukan" });
  logJson("INFO", "Favorit dihapus", req.requestId, { user_id: req.userId, favorite_id: req.params.id });
  res.json({ message: "Favorit dihapus" });
}

async function getSubscriptions(req, res) {
  res.json(await subService.listSubscriptions(req.userId));
}

async function createSubscription(req, res) {
  const cityInput = (req.body?.city || "").trim();
  if (!cityInput) return res.status(400).json({ error: "Field 'city' wajib diisi" });

  try {
    const result = await subService.addSubscription(req.userId, cityInput, req.requestId);
    if (result.error) return res.status(result.error.status).json({ error: result.error.message });
    logJson("INFO", "Langganan ditambahkan", req.requestId, { user_id: req.userId, city: result.city });
    res.status(201).json(result);
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Kota sudah di-subscribe" });
    res.status(500).json({ error: "Gagal menyimpan langganan" });
  }
}

async function deleteSubscription(req, res) {
  const affected = await subService.removeSubscription(req.params.id, req.userId);
  if (affected === 0) return res.status(404).json({ error: "Langganan tidak ditemukan" });
  logJson("INFO", "Langganan dihapus", req.requestId, { user_id: req.userId, subscription_id: req.params.id });
  res.json({ message: "Langganan dihapus" });
}

async function getNotifications(req, res) {
  res.json(await subService.listNotifications(req.userId));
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
