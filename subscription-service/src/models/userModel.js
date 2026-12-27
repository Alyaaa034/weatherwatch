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

module.exports = { createUser, findUserByEmail, updateVerifyToken, verifyUserByToken };
