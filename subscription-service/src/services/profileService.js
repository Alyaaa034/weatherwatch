const bcrypt = require("bcryptjs");
const {
  findProfileById,
  findUserPasswordById,
  updateNameById,
  updatePasswordById,
} = require("../models/userModel");

async function getProfile(userId) {
  return findProfileById(userId);
}

async function updateProfileName(userId, name) {
  await updateNameById(userId, name);
  return findProfileById(userId);
}

async function changePassword(userId, currentPassword, newPassword) {
  const user = await findUserPasswordById(userId);
  if (!user) return { error: { status: 404, message: "Akun tidak ditemukan" } };

  const match = await bcrypt.compare(currentPassword, user.password_hash);
  if (!match) {
    return {
      error: {
        status: 400,
        message: "Password lama salah",
        errors: { current_password: "Password lama salah" },
      },
    };
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await updatePasswordById(userId, hash);
  return { ok: true };
}

module.exports = { getProfile, updateProfileName, changePassword };
