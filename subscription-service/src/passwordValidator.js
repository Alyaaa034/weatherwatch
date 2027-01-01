const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

function validatePassword(password, label = "Password") {
  if (!password) return `${label} wajib diisi`;
  if (!PASSWORD_RE.test(password)) {
    return `${label} minimal 8 karakter dan harus mengandung huruf besar, huruf kecil, angka, dan simbol`;
  }
  return "";
}

module.exports = { validatePassword };
