const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { sendVerificationEmail } = require("../clients/mailClient");
const {
  createUser,
  findUserByEmail,
  updateVerifyToken,
  verifyUserByToken,
} = require("../models/userModel");

const JWT_SECRET = process.env.JWT_SECRET;

function newTokenData() {
  return {
    token: crypto.randomBytes(24).toString("hex"),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  };
}

async function registerUser(name, email, password) {
  const hash = await bcrypt.hash(password, 10);
  const { token, expiresAt } = newTokenData();
  const id = await createUser(name, email, hash, token, expiresAt);
  await sendVerificationEmail(email, name, token);
  return { id, name, email };
}

async function loginUser(email, password) {
  const user = await findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return { error: { status: 401, message: "Kredensial tidak valid" } };
  }
  if (!user.is_verified) {
    return { error: { status: 403, message: "Silakan verifikasi email terlebih dahulu" } };
  }
  const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, {
    expiresIn: "24h",
  });
  return { token, user: { id: user.id, name: user.name, email: user.email } };
}

async function resendVerification(email) {
  const user = await findUserByEmail(email);
  if (!user) return { error: { status: 404, message: "Email tidak terdaftar" } };
  if (user.is_verified) return { error: { status: 400, message: "Akun sudah terverifikasi" } };

  const { token, expiresAt } = newTokenData();
  await updateVerifyToken(user.id, token, expiresAt);
  await sendVerificationEmail(email, user.name, token);
  return { ok: true };
}

async function verifyAccount(token) {
  return verifyUserByToken(token);
}

module.exports = { registerUser, loginUser, resendVerification, verifyAccount };
