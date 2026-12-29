import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

function BrandLogo({ pill = false }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2.5 text-[#0F1E3D] self-start ${
        pill ? "glass-card rounded-full px-4 py-1.5" : ""
      }`}
    >
      <svg className="w-9 h-9 shrink-0" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="20" cy="18" r="9" fill="#FBBF24" />
        <path
          d="M16 36H34C38.4 36 42 32.4 42 28C42 23.9 38.8 20.4 34.8 20C33.5 15.4 29.3 12 24.3 12C18.3 12 13.4 16.9 13.4 22.9C13.4 23.2 13.4 23.5 13.5 23.8C10.4 24.5 8 27.3 8 30.7C8 34.5 11.1 36 16 36Z"
          fill="#FFFFFF"
          stroke="#BAE6FD"
          strokeWidth="1.5"
        />
      </svg>
      <span className="font-display text-xl font-semibold tracking-tight">WeatherWatch</span>
    </Link>
  );
}

export default function Layout({ user, onLogout, toast, onCloseToast, children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAuthPage = pathname === "/masuk";
  const [guestQuery, setGuestQuery] = useState("");

  const navItems = [
    { to: "/", icon: "dashboard", label: "Beranda" },
    { to: "/favorit", icon: "favorite", label: "Favorit" },
    { to: "/notifikasi", icon: "notifications", label: "Notifikasi" },
  ];

  return (
    <div className="min-h-screen p-4 md:p-6 pb-24 md:pb-6">
      {toast && (() => {
        const toastMap = {
          error: { cls: "bg-[#FEE2E2] text-[#7F1D1D] border-[#FCA5A5]", icon: "cancel" },
          rain: { cls: "bg-[#FEF3C7] text-[#78350F] border-[#FCD34D]", icon: "rainy" },
          heat: { cls: "bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74]", icon: "wb_sunny" },
          success: { cls: "bg-[#DCFCE7] text-[#166534] border-[#86EFAC]", icon: "check_circle" },
        };
        const t = toastMap[toast.type] || toastMap.success;
        return (
          <div
            role="alert"
            className={`fixed top-4 right-4 z-50 max-w-sm rounded-xl px-4 py-3 shadow-lg flex items-center gap-3 text-sm font-medium border ${t.cls}`}
          >
            <span className="material-symbols-outlined text-lg">{t.icon}</span>
            <span className="flex-1">{toast.message}</span>
            <button onClick={onCloseToast} className="opacity-70 hover:opacity-100 cursor-pointer">
              ✕
            </button>
          </div>
        );
      })()}

      {user && (
        <aside className="hidden md:flex md:fixed md:top-6 md:bottom-6 md:left-6 md:w-64 flex-col justify-between glass-card rounded-3xl p-6 z-30">
          <div className="flex flex-col gap-6">
            <BrandLogo />
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active = pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[#175CD3] text-white"
                        : "text-[#3D4F70] hover:bg-[#DCE9FF] hover:text-[#0B357A]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-xl">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col gap-3 pt-4 border-t border-[#C7DAF2]">
            <Link
              to="/profil"
              className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${
                pathname === "/profil" ? "bg-[#DCE9FF]" : "hover:bg-[#E0EEFF]/60"
              }`}
            >
              <span className="w-9 h-9 rounded-full bg-[#DCE9FF] text-[#0B357A] font-display font-semibold flex items-center justify-center shrink-0">
                {user.name?.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{user.name}</p>
                <p className="text-xs text-[#3D4F70] truncate">{user.email}</p>
              </div>
              <span className="material-symbols-outlined text-base text-[#3D4F70]">edit</span>
            </Link>
            <button
              onClick={onLogout}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl glass-card-subtle text-sm font-semibold hover:bg-[#FEE2E2] hover:text-[#7F1D1D] cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">logout</span>
              <span>Keluar</span>
            </button>
          </div>
        </aside>
      )}

      <main className={`${user ? "md:ml-[280px]" : "max-w-5xl mx-auto"} min-w-0 flex flex-col gap-6`}>
        {!user && isAuthPage && (
          <div className="flex items-center justify-between gap-4">
            <BrandLogo pill />
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card text-[#0F1E3D] text-sm font-semibold hover:bg-[#DCE9FF] cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">arrow_back</span>
              <span>Kembali</span>
            </button>
          </div>
        )}

        {!user && !isAuthPage && (
          <header className="glass-card rounded-2xl px-4 py-3 flex flex-wrap md:flex-nowrap items-center justify-between gap-3">
            <div className="order-1">
              <BrandLogo />
            </div>

            <Link
              to="/masuk"
              className="order-2 md:order-3 inline-flex items-center justify-center px-5 py-2 rounded-xl bg-[#175CD3] text-white text-sm font-semibold hover:opacity-90 shrink-0"
            >
              Masuk
            </Link>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = guestQuery.trim();
                if (q) navigate(`/?city=${encodeURIComponent(q)}`);
              }}
              className="order-3 md:order-2 w-full md:flex-1 md:max-w-xl flex items-center gap-2"
            >
              <div className="relative flex-1 flex items-center">
                <span className="material-symbols-outlined text-lg text-[#3D4F70] absolute left-3 pointer-events-none">
                  search
                </span>
                <input
                  type="search"
                  value={guestQuery}
                  onChange={(e) => setGuestQuery(e.target.value)}
                  placeholder="Cari kota di Indonesia (mis. Padang, Jakarta, Bandung)"
                  className="w-full pl-10 pr-3 py-2 rounded-xl glass-card-subtle text-sm focus:outline-none focus:ring-2 focus:ring-[#175CD3]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#175CD3] text-white text-sm font-semibold hover:opacity-90 cursor-pointer shrink-0"
              >
                Cari
              </button>
            </form>
          </header>
        )}
        {children}
      </main>

      {user && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-card border-t border-[#C7DAF2] px-2 py-2 flex items-center justify-around">
          {navItems.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-xs font-semibold ${
                  active ? "text-[#175CD3]" : "text-[#3D4F70]"
                }`}
              >
                <span className="material-symbols-outlined text-xl">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            to="/profil"
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-xs font-semibold ${
              pathname === "/profil" ? "text-[#175CD3]" : "text-[#3D4F70]"
            }`}
          >
            <span className="material-symbols-outlined text-xl">person</span>
            <span>Profil</span>
          </Link>
        </nav>
      )}
    </div>
  );
}
