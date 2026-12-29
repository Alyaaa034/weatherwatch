const { pool } = require("./db");

async function listFavorites(userId) {
  const [rows] = await pool.query(
    "SELECT id, city, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC",
    [userId]
  );
  return rows;
}

async function insertFavorite(userId, city) {
  const [result] = await pool.query(
    "INSERT INTO favorites (user_id, city) VALUES (?, ?)",
    [userId, city]
  );
  return result.insertId;
}

async function removeFavorite(id, userId) {
  const [result] = await pool.query(
    "DELETE FROM favorites WHERE id = ? AND user_id = ?",
    [id, userId]
  );
  return result.affectedRows;
}

async function listSubscriptions(userId) {
  const [rows] = await pool.query(
    "SELECT id, city, created_at FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC",
    [userId]
  );
  return rows;
}

async function insertSubscription(userId, city) {
  const [result] = await pool.query(
    "INSERT INTO subscriptions (user_id, city) VALUES (?, ?)",
    [userId, city]
  );
  return result.insertId;
}

async function removeSubscription(id, userId) {
  const [result] = await pool.query(
    "DELETE FROM subscriptions WHERE id = ? AND user_id = ?",
    [id, userId]
  );
  return result.affectedRows;
}

async function listNotifications(userId) {
  const [rows] = await pool.query(
    "SELECT id, city, message, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC",
    [userId]
  );
  return rows;
}

async function findSubscribersByCity(city) {
  const [rows] = await pool.query("SELECT user_id FROM subscriptions WHERE city = ?", [city]);
  return rows;
}

async function insertNotification(userId, city, message) {
  await pool.query("INSERT INTO notifications (user_id, city, message) VALUES (?, ?, ?)", [
    userId,
    city,
    message,
  ]);
}

async function listDistinctSubscribedCities() {
  const [rows] = await pool.query("SELECT DISTINCT city FROM subscriptions");
  return rows;
}

module.exports = {
  listFavorites,
  insertFavorite,
  removeFavorite,
  listSubscriptions,
  insertSubscription,
  removeSubscription,
  listNotifications,
  findSubscribersByCity,
  insertNotification,
  listDistinctSubscribedCities,
};
