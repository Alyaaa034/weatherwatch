import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import PasswordInput from "../components/PasswordInput";

export default function ProfilePage({ user, onUserUpdate, onLogout, showToast }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [nameInput, setNameInput] = useState(user?.name || "");
  const [nameError, setNameError] = useState("");
  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [pwErrors, setPwErrors] = useState({});

  useEffect(() => {
    if (!user) return navigate("/masuk");
    setLoading(true);
    api
      .getProfile()
      .then((res) => {
        setProfile(res.data);
        setNameInput(res.data.name || "");
      })
      .catch((err) => {
        if (err.status >= 500) showToast("error", err.message);
      })
      .finally(() => setLoading(false));
  }, [user]);

  async function handleSaveName(e) {
    e.preventDefault();
    setNameError("");
    if (!nameInput.trim()) {
      return setNameError("Nama wajib diisi");
    }

    try {
      const res = await api.updateProfile(nameInput.trim());
      setProfile(res.data);
      onUserUpdate({ id: res.data.id, name: res.data.name, email: res.data.email });
      showToast("success", res.message);
    } catch (err) {
      if (err.errors?.name) setNameError(err.errors.name);
      if (err.status >= 500 || !err.errors?.name) showToast("error", err.message);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwErrors({});
    const localErrors = {};
    if (!pwForm.current_password) localErrors.current_password = "Password lama wajib diisi";
    if (!pwForm.new_password) localErrors.new_password = "Password baru wajib diisi";
    else if (pwForm.new_password.length < 8) localErrors.new_password = "Minimal 8 karakter";
    if (!pwForm.confirm_password) localErrors.confirm_password = "Konfirmasi password wajib diisi";
    else if (pwForm.confirm_password !== pwForm.new_password) {
      localErrors.confirm_password = "Konfirmasi password baru tidak cocok";
    }
    if (Object.keys(localErrors).length > 0) return setPwErrors(localErrors);

    try {
      const res = await api.changePassword(pwForm);
      setPwForm({ current_password: "", new_password: "", confirm_password: "" });
      showToast("success", res.message);
    } catch (err) {
      setPwErrors(err.errors || {});
      if (err.status >= 500 || err.errors?.current_password === "Password lama salah") {
        showToast("error", err.message);
      }
    }
  }

  if (!user) return null;

  const display = profile || user;

  return (
    <div className="max-w-3xl mx-auto w-full flex flex-col gap-6">
      <section className="glass-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <span className="w-16 h-16 rounded-full bg-[#DCE9FF] text-[#0B357A] font-display text-xl font-bold flex items-center justify-center shrink-0">
            {display.name?.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold truncate">{display.name}</h1>
            <p className="text-sm text-[#3D4F70] truncate">{display.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#166534]">
                Email Terverifikasi
              </span>
              <span className="text-xs text-[#3D4F70]">
                Favorit: <strong>{loading ? "..." : display.favorites_count ?? 0}</strong> · Langganan:{" "}
                <strong>{loading ? "..." : display.subscriptions_count ?? 0}</strong>
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="md:hidden px-4 py-2 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] cursor-pointer"
        >
          Keluar
        </button>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <form onSubmit={handleSaveName} className="glass-card rounded-3xl p-6 flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Edit Profil</h2>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold">Nama Lengkap</label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="px-4 py-2 rounded-xl glass-card-subtle text-sm focus:outline-none focus:ring-2 focus:ring-[#175CD3]"
            />
            {nameError && <span className="text-xs text-[#B91C1C]">{nameError}</span>}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold">Email</label>
            <div className="relative flex items-center">
              <input
                type="email"
                value={display.email}
                disabled
                className="w-full pl-4 pr-10 py-2 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-500 cursor-not-allowed"
              />
              <span className="material-symbols-outlined text-base text-slate-400 absolute right-3 pointer-events-none">
                lock
              </span>
            </div>
            <span className="text-xs text-[#647899]">Email tidak dapat diubah</span>
          </div>

          <button
            type="submit"
            className="mt-1 py-2.5 rounded-xl bg-[#175CD3] text-white text-sm font-semibold hover:opacity-90 cursor-pointer"
          >
            Simpan Profil
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="glass-card rounded-3xl p-6 flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Ganti Password</h2>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold">Password Lama</label>
            <PasswordInput
              value={pwForm.current_password}
              onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
              placeholder="Masukkan password lama"
              error={pwErrors.current_password}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold">Password Baru</label>
            <PasswordInput
              value={pwForm.new_password}
              onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
              placeholder="Minimal 8 karakter"
              error={pwErrors.new_password}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold">Konfirmasi Password Baru</label>
            <PasswordInput
              value={pwForm.confirm_password}
              onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
              placeholder="Ulangi password baru"
              error={pwErrors.confirm_password}
            />
          </div>

          <button
            type="submit"
            className="mt-1 py-2.5 rounded-xl bg-[#175CD3] text-white text-sm font-semibold hover:opacity-90 cursor-pointer"
          >
            Simpan Password
          </button>
        </form>
      </div>
    </div>
  );
}
