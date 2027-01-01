const { logJson } = require("../logger");
const { validatePassword } = require("../passwordValidator");
const profileService = require("../services/profileService");

async function getProfile(req, res) {
  const profile = await profileService.getProfile(req.userId);
  if (!profile) return res.status(404).json({ message: "Akun tidak ditemukan" });
  res.json({ message: "Profil berhasil dimuat", data: profile });
}

async function updateProfile(req, res) {
  const name = (req.body?.name || "").trim();
  if (!name) {
    return res.status(400).json({
      message: "Nama wajib diisi",
      errors: { name: "Nama wajib diisi" },
    });
  }

  try {
    const updated = await profileService.updateProfileName(req.userId, name);
    logJson("INFO", "Nama profil diperbarui", req.requestId, { user_id: req.userId });
    res.json({ message: "Profil berhasil diperbarui", data: updated });
  } catch (err) {
    logJson("ERROR", "Gagal memperbarui profil", req.requestId, { error: err.message });
    res.status(500).json({ message: "Gagal memperbarui profil" });
  }
}

async function changePassword(req, res) {
  const currentPassword = req.body?.current_password || "";
  const newPassword = req.body?.new_password || "";
  const confirmPassword = req.body?.confirm_password || "";

  const errors = {};
  if (!currentPassword) errors.current_password = "Password lama wajib diisi";
  const pwErr = validatePassword(newPassword, "Password baru");
  if (pwErr) errors.new_password = pwErr;
  if (!confirmPassword) errors.confirm_password = "Konfirmasi password baru wajib diisi";
  else if (confirmPassword !== newPassword) {
    errors.confirm_password = "Konfirmasi password baru tidak cocok";
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: "Periksa kembali form password", errors });
  }

  try {
    const result = await profileService.changePassword(req.userId, currentPassword, newPassword);
    if (result.error) {
      logJson("WARN", "Gagal ganti password", req.requestId, { user_id: req.userId });
      return res.status(result.error.status).json({
        message: result.error.message,
        errors: result.error.errors || {},
      });
    }
    logJson("INFO", "Password berhasil diubah", req.requestId, { user_id: req.userId });
    res.json({ message: "Password berhasil diubah" });
  } catch (err) {
    logJson("ERROR", "Gagal mengubah password", req.requestId, { error: err.message });
    res.status(500).json({ message: "Gagal mengubah password" });
  }
}

module.exports = { getProfile, updateProfile, changePassword };
