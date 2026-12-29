import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, saveAuth } from "../api/client";
import PasswordInput from "../components/PasswordInput";

export default function AuthPage({ onLoginSuccess, showToast }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [verifyNotice, setVerifyNotice] = useState("");

  function switchTab(nextMode) {
    setMode(nextMode);
    setErrors({});
    setUnverifiedEmail("");
    setVerifyNotice("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});

    if (mode === "login") {
      const localErrors = {};
      if (!form.email.trim()) localErrors.email = "Email wajib diisi";
      if (!form.password) localErrors.password = "Password wajib diisi";
      if (Object.keys(localErrors).length > 0) return setErrors(localErrors);
    } else {
      const localErrors = {};
      if (!form.name.trim()) localErrors.name = "Nama wajib diisi";
      if (!form.email.trim()) localErrors.email = "Email wajib diisi";
      if (!form.password) localErrors.password = "Password wajib diisi";
      else if (form.password.length < 8) localErrors.password = "Password minimal 8 karakter";
      if (!form.confirmPassword) localErrors.confirmPassword = "Konfirmasi password wajib diisi";
      else if (form.confirmPassword !== form.password) {
        localErrors.confirmPassword = "Konfirmasi password tidak cocok";
      }
      if (Object.keys(localErrors).length > 0) return setErrors(localErrors);
    }

    try {
      if (mode === "login") {
        const res = await api.login({ email: form.email, password: form.password });
        saveAuth(res.token, res.user);
        onLoginSuccess(res.user);
        navigate("/");
      } else {
        const targetEmail = form.email.trim();
        const res = await api.register({
          name: form.name,
          email: targetEmail,
          password: form.password,
        });
        showToast("success", res.message);
        setForm({ ...form, email: targetEmail, password: "", confirmPassword: "" });
        setMode("login");
        setUnverifiedEmail(targetEmail);
        setVerifyNotice(`Cek email ${targetEmail} untuk verifikasi akun sebelum login.`);
      }
    } catch (err) {
      setErrors(err.errors || {});
      if (err.status === 403) {
        const targetEmail = form.email.trim();
        setUnverifiedEmail(targetEmail);
        setVerifyNotice(`Email ${targetEmail} belum diverifikasi. Silakan cek email Anda.`);
      }
      if (err.status !== 400 || Object.keys(err.errors || {}).length === 0) {
        showToast("error", err.message);
      }
    }
  }

  async function handleResend() {
    if (!unverifiedEmail) return;
    try {
      const res = await api.resendVerify(unverifiedEmail);
      showToast("success", res.message);
    } catch (err) {
      showToast("error", err.message);
    }
  }

  return (
    <div className="max-w-md mx-auto w-full my-6 glass-card rounded-3xl p-6 flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#E0EEFF]">
        <button
          type="button"
          onClick={() => switchTab("login")}
          className={`py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            mode === "login" ? "bg-[#175CD3] text-white" : "text-[#3D4F70]"
          }`}
        >
          Masuk
        </button>
        <button
          type="button"
          onClick={() => switchTab("register")}
          className={`py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            mode === "register" ? "bg-[#175CD3] text-white" : "text-[#3D4F70]"
          }`}
        >
          Daftar
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {mode === "register" && (
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold">Nama</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Nama lengkap"
              className="px-4 py-2 rounded-xl glass-card-subtle text-sm focus:outline-none focus:ring-2 focus:ring-[#175CD3]"
            />
            {errors.name && <span className="text-xs text-[#B91C1C]">{errors.name}</span>}
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold">Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => {
              setForm({ ...form, email: e.target.value });
              setUnverifiedEmail("");
              setVerifyNotice("");
            }}
            placeholder="nama@email.com"
            className="px-4 py-2 rounded-xl glass-card-subtle text-sm focus:outline-none focus:ring-2 focus:ring-[#175CD3]"
          />
          {errors.email && <span className="text-xs text-[#B91C1C]">{errors.email}</span>}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold">Password</label>
          <PasswordInput
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Minimal 8 karakter"
            error={errors.password}
          />
        </div>

        {mode === "register" && (
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold">Konfirmasi Password</label>
            <PasswordInput
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Ulangi password"
              error={errors.confirmPassword}
            />
          </div>
        )}

        <button
          type="submit"
          className="py-2.5 rounded-xl bg-[#175CD3] text-white text-sm font-semibold hover:opacity-90 cursor-pointer"
        >
          {mode === "login" ? "Masuk" : "Daftar Akun"}
        </button>
      </form>

      {unverifiedEmail && (
        <div className="rounded-2xl bg-[#FEF3C7] text-[#78350F] p-3.5 flex flex-col gap-2 text-xs text-center">
          <p>{verifyNotice}</p>
          <button
            type="button"
            onClick={handleResend}
            className="font-semibold text-[#175CD3] hover:underline cursor-pointer"
          >
            Kirim ulang email verifikasi
          </button>
        </div>
      )}
    </div>
  );
}
