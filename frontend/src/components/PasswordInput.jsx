import { useState } from "react";

const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export function validatePassword(password, label = "Password") {
  if (!password) return `${label} wajib diisi`;
  if (!PASSWORD_RE.test(password)) {
    return `${label} minimal 8 karakter, harus ada huruf besar, kecil, angka, dan simbol`;
  }
  return "";
}

export default function PasswordInput({ value, onChange, placeholder, error }) {
  const [show, setShow] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <div className="relative flex items-center">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full pl-4 pr-10 py-2 rounded-xl glass-card-subtle text-sm focus:outline-none focus:ring-2 focus:ring-[#175CD3]"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
          className="absolute right-3 text-[#3D4F70] hover:text-[#0F1E3D] cursor-pointer flex items-center"
        >
          <span className="material-symbols-outlined text-lg">
            {show ? "visibility_off" : "visibility"}
          </span>
        </button>
      </div>
      {error && <span className="text-xs text-[#B91C1C]">{error}</span>}
    </div>
  );
}
