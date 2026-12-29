import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";

export default function FavoritesPage({ user, showToast, askConfirm }) {
  const navigate = useNavigate();
  const [cityInput, setCityInput] = useState("");
  const [cityError, setCityError] = useState("");
  const [favs, setFavs] = useState([]);
  const [subs, setSubs] = useState([]);

  async function loadData() {
    try {
      const [fRes, sRes] = await Promise.all([api.getFavorites(), api.getSubscriptions()]);
      setFavs(fRes.data || []);
      setSubs(sRes.data || []);
    } catch (err) {
      if (err.status >= 500) showToast("error", err.message);
    }
  }

  useEffect(() => {
    if (!user) return navigate("/masuk");
    loadData();
  }, [user]);

  function handleAdd(e) {
    e.preventDefault();
    setCityError("");
    const target = cityInput.trim();
    if (!target) {
      return setCityError("Kota wajib diisi");
    }
    askConfirm({
      title: "Tambah Favorit",
      message: `Simpan ${target} ke daftar kota favorit?`,
      onConfirm: async () => {
        try {
          const res = await api.addFavorite(target);
          showToast("success", res.message);
          setCityInput("");
          loadData();
        } catch (err) {
          setCityError(err.errors?.city || "");
          if (err.status === 409 || err.status >= 500) showToast("error", err.message);
        }
      },
    });
  }

  function handleToggleSub(cityName, existingSub) {
    askConfirm({
      title: existingSub ? "Berhenti Subscribe" : "Subscribe Kota",
      message: existingSub
        ? `Berhenti berlangganan notifikasi untuk kota ${cityName}?`
        : `Aktifkan notifikasi cuaca untuk kota ${cityName}?`,
      danger: Boolean(existingSub),
      onConfirm: async () => {
        try {
          const res = existingSub
            ? await api.deleteSubscription(existingSub.id)
            : await api.addSubscription(cityName);
          showToast("success", res.message);
          loadData();
        } catch (err) {
          showToast("error", err.message);
        }
      },
    });
  }

  function handleDeleteFav(fav) {
    askConfirm({
      title: "Hapus Favorit",
      message: `Hapus ${fav.city} dari daftar favorit?`,
      danger: true,
      onConfirm: async () => {
        try {
          const res = await api.deleteFavorite(fav.id);
          showToast("success", res.message);
          loadData();
        } catch (err) {
          showToast("error", err.message);
        }
      },
    });
  }

  const cityMap = new Map();
  favs.forEach((f) => {
    cityMap.set(f.city.toLowerCase(), { city: f.city, fav: f, sub: null });
  });
  subs.forEach((s) => {
    const key = s.city.toLowerCase();
    const prev = cityMap.get(key) || { city: s.city, fav: null, sub: null };
    cityMap.set(key, { ...prev, sub: s });
  });
  const myCities = Array.from(cityMap.values());

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Kota Saya</h1>

      <form onSubmit={handleAdd} className="glass-card rounded-2xl p-5 flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            placeholder="Tambah kota favorit (mis. Bukittinggi)..."
            className="flex-1 min-w-52 px-4 py-2 rounded-xl glass-card-subtle text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#175CD3] text-white text-sm font-semibold cursor-pointer"
          >
            Tambah Favorit
          </button>
        </div>
        {cityError && <span className="text-xs text-[#B91C1C]">{cityError}</span>}
      </form>

      <section className="glass-card rounded-3xl p-6 flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Daftar Kota Saya</h2>
        {myCities.length === 0 ? (
          <p className="text-sm text-[#3D4F70]">Belum ada kota favorit maupun langganan.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {myCities.map((item) => (
              <div
                key={item.city}
                className="glass-card-subtle rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/?city=${encodeURIComponent(item.city)}`)}
                    className="font-semibold text-sm hover:text-[#175CD3] cursor-pointer"
                  >
                    {item.city}
                  </button>
                  {item.fav && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCE9FF] text-[#0B357A]">
                      Favorit
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggleSub(item.city, item.sub)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      item.sub
                        ? "bg-[#FEF3C7] text-[#78350F] hover:bg-[#FDE68A]"
                        : "bg-[#175CD3] text-white hover:opacity-90"
                    }`}
                  >
                    {item.sub ? "Berhenti" : "Subscribe"}
                  </button>
                  {item.fav && (
                    <button
                      onClick={() => handleDeleteFav(item.fav)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#B91C1C] text-white hover:bg-[#991B1B] cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
