const { pool } = require("./db");

async function createUser(name, email, passwordHash, verifyToken, verifyExpiresAt) {
  const [result] = await pool.query(
    "INSERT INTO users (name, email, password_hash, is_verified, verify_token, verify_expires_at) VALUES (?, ?, ?, FALSE, ?, ?)",
    [name, email, passwordHash, verifyToken, verifyExpiresAt]
  );
  return result.insertId;
}

async function findUserByEmail(email) {
  const [rows] = await pool.query(
    "SELECT id, name, email, password_hash, is_verified FROM users WHERE email = ?",
    [email]
  );
  return rows[0] || null;
}

async function findProfileById(userId) {
  const [rows] = await pool.query(
    "SELECT id, name, email, is_verified, created_at FROM users WHERE id = ?",
    [userId]
  );
  if (!rows[0]) return null;
  const [[favCount]] = await pool.query("SELECT COUNT(*) AS total FROM favorites WHERE user_id = ?", [userId]);
  const [[subCount]] = await pool.query("SELECT COUNT(*) AS total FROM subscriptions WHERE user_id = ?", [userId]);
  return {
    ...rows[0],
    is_verified: Boolean(rows[0].is_verified),
    favorites_count: favCount.total,
    subscriptions_count: subCount.total,
  };
}

async function findUserPasswordById(userId) {
  const [rows] = await pool.query("SELECT id, password_hash FROM users WHERE id = ?", [userId]);
  return rows[0] || null;
}

async function updateNameById(userId, name) {
  await pool.query("UPDATE users SET name = ? WHERE id = ?", [name, userId]);
}

async function updatePasswordById(userId, passwordHash) {
  await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, userId]);
}

async function updateVerifyToken(userId, token, expiresAt) {
  await pool.query(
    "UPDATE users SET verify_token = ?, verify_expires_at = ? WHERE id = ?",
    [token, expiresAt, userId]
  );
}

async function verifyUserByToken(token) {
  const [rows] = await pool.query(
    "SELECT id FROM users WHERE verify_token = ? AND verify_expires_at > NOW()",
    [token]
  );
  if (!rows[0]) return false;
  await pool.query(
    "UPDATE users SET is_verified = TRUE, verify_token = NULL, verify_expires_at = NULL WHERE id = ?",
    [rows[0].id]
  );
  return true;
}

module.exports = {
  createUser,
  findUserByEmail,
  findProfileById,
  findUserPasswordById,
  updateNameById,
  updatePasswordById,
  updateVerifyToken,
  verifyUserByToken,
};
