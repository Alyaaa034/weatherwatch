import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { HourlyChart, RainGauge, SunArc, notifStyle, weatherInfo } from "../components/WeatherVisuals";

function formatTime(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function dayName(dateStr) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long" });
}

function formatTemp(celsius, unit = "C") {
  if (celsius == null) return "-";
  const val = unit === "F" ? (celsius * 9) / 5 + 32 : celsius;
  return `${Math.round(val)}°${unit}`;
}

export default function HomePage({ user, showToast, askConfirm }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const unit = "C";
  const paramCity = params.get("city");
  const [city, setCity] = useState(paramCity || "Jakarta");
  const [query, setQuery] = useState("");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [favs, setFavs] = useState([]);
  const [subs, setSubs] = useState([]);
  const [favWeather, setFavWeather] = useState({});
  const [notifs, setNotifs] = useState([]);

  async function loadWeather(targetCity, forceRefresh = false) {
    setLoading(true);
    try {
      const data = forceRefresh ? await api.refreshWeather(targetCity) : await api.getWeather(targetCity);
      setWeather(data);
      setCity(data.location.name);
    } catch (err) {
      if (err.status >= 500 || err.status === 404) showToast("error", err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadFavWeathers(favList) {
    const entries = await Promise.all(
      favList.slice(0, 4).map(async (f) => {
        try {
          const w = await api.getWeather(f.city);
          return [f.city, w.current];
        } catch {
          return [f.city, null];
        }
      })
    );
    setFavWeather(Object.fromEntries(entries));
  }

  async function loadUserExtras(pickInitialCity = false) {
    if (!user) return;
    try {
      const [fRes, sRes, nRes] = await Promise.all([
        api.getFavorites(),
        api.getSubscriptions(),
        api.getNotifications(),
      ]);
      const favList = fRes.data || [];
      const subList = sRes.data || [];
      setFavs(favList);
      setSubs(subList);
      setNotifs((nRes.data || []).slice(0, 3));
      loadFavWeathers(favList);

      if (pickInitialCity && !paramCity) {
        const startCity = favList[0]?.city || "Jakarta";
        loadWeather(startCity);
      }
    } catch {
      // Abaikan jika gagal memuat data tambahan
    }
  }

  useEffect(() => {
    if (paramCity || !user) {
      loadWeather(paramCity || "Jakarta");
    }
  }, [paramCity, user]);

  useEffect(() => {
    loadUserExtras(!paramCity);
  }, [user]);

  function handleSaveFavorite() {
    if (!user) {
      return navigate("/masuk");
    }
    askConfirm({
      title: "Tambah Favorit",
      message: `Simpan ${city} ke daftar kota favorit?`,
      onConfirm: async () => {
        try {
          const res = await api.addFavorite(city);
          showToast("success", res.message);
          loadUserExtras();
        } catch (err) {
          showToast("error", err.message);
        }
      },
    });
  }

  function handleSubscribe() {
    if (!user) {
      return navigate("/masuk");
    }
    askConfirm({
      title: "Berlangganan Notifikasi",
      message: `Aktifkan notifikasi cuaca untuk kota ${city}?`,
      onConfirm: async () => {
        try {
          const res = await api.addSubscription(city);
          showToast("success", res.message);
          loadUserExtras();
        } catch (err) {
          showToast("error", err.message);
        }
      },
    });
  }

  const cur = weather?.current;
  const info = weatherInfo(cur?.weather_code ?? 0);
  const rainChance = weather?.hourly?.[0]?.rain_chance ?? 0;
  const today = weather?.daily?.[0];
  const isFav = Boolean(user && favs.some((f) => f.city.toLowerCase() === city.toLowerCase()));
  const isSub = Boolean(user && subs.some((s) => s.city.toLowerCase() === city.toLowerCase()));

  return (
    <div className="flex flex-col gap-6">
      {user && (
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Halo, {user.name}</h1>
            <p className="text-sm text-[#3D4F70]">
              Pantau cuaca dan kota favorit Anda hari ini.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) loadWeather(query.trim());
            }}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kota (mis. Jakarta)..."
              className="flex-1 sm:w-64 px-4 py-2 rounded-xl glass-card text-sm focus:outline-none focus:ring-2 focus:ring-[#175CD3]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#175CD3] text-white text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              Cari
            </button>
          </form>
        </header>
      )}

      {!user && (
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 border border-[#93C5FD]">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[#175CD3]">notifications_active</span>
            <p className="text-sm">
              Masuk untuk menyimpan kota favorit dan mendapat notifikasi saat cuaca diperbarui.
            </p>
          </div>
          <Link
            to="/masuk"
            className="px-4 py-1.5 rounded-xl bg-[#DCE9FF] text-[#0B357A] text-sm font-semibold"
          >
            Masuk Sekarang
          </Link>
        </div>
      )}

      {loading && !weather ? (
        <div className="glass-card rounded-3xl p-8 text-center text-sm text-[#3D4F70]">
          Memuat data cuaca...
        </div>
      ) : (
        weather && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-6">
              <article className="lg:col-span-5 glass-card rounded-3xl p-6 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-semibold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[#175CD3]">location_on</span>
                      {weather.location.name}
                    </h2>
                    <p className="text-xs font-mono text-[#3D4F70]">
                      Diperbarui: {formatTime(weather.updated_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadWeather(city, true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl glass-card-subtle text-xs font-semibold hover:bg-[#DCE9FF] cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">refresh</span>
                    Refresh
                  </button>
                </div>

                {weather.stale && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FEF3C7] text-[#78350F] text-xs font-semibold self-start">
                    <span className="material-symbols-outlined text-base">warning</span>
                    Menampilkan data terakhir · {formatTime(weather.updated_at)}
                  </div>
                )}

                <div className="flex items-center justify-between py-2">
                  <div>
                    <div className="text-5xl font-display font-bold tabular-nums">
                      {formatTemp(cur.temperature, unit)}
                    </div>
                    <div className="text-base text-[#3D4F70] font-medium">{info.label}</div>
                  </div>
                  <span className="material-symbols-outlined text-6xl text-[#175CD3]">{info.icon}</span>
                </div>

                <div className="glass-card-subtle rounded-xl px-4 py-2.5 flex items-center justify-between">
                  <span className="text-sm text-[#3D4F70]">Kelembapan</span>
                  <span className="font-display font-semibold tabular-nums">{cur.humidity}%</span>
                </div>

                <div className="rounded-xl bg-[#DCE9FF]/70 p-3 flex items-center gap-3 text-sm">
                  <span className="material-symbols-outlined text-[#175CD3]">tips_and_updates</span>
                  <span>{info.tip}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#C7DAF2]">
                  <button
                    type="button"
                    disabled={isFav}
                    onClick={handleSaveFavorite}
                    className={`px-3 py-2 rounded-xl text-sm font-semibold ${
                      isFav
                        ? "bg-[#DCE9FF] text-[#0B357A] opacity-75 cursor-not-allowed"
                        : "glass-card-subtle hover:bg-[#DCE9FF] cursor-pointer"
                    }`}
                  >
                    {isFav ? "Tersimpan" : "Simpan Favorit"}
                  </button>
                  <button
                    type="button"
                    disabled={isSub}
                    onClick={handleSubscribe}
                    className={`px-3 py-2 rounded-xl text-sm font-semibold ${
                      isSub
                        ? "bg-[#DCE9FF] text-[#0B357A] opacity-75 cursor-not-allowed"
                        : "bg-[#175CD3] text-white hover:opacity-90 cursor-pointer"
                    }`}
                  >
                    {isSub ? "Berlangganan" : "Subscribe"}
                  </button>
                </div>
              </article>

              {user ? (
                <section className="lg:col-span-7 glass-card rounded-3xl p-6 flex flex-col gap-4">
                  <h2 className="text-xl font-semibold">Sorotan Hari Ini</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                    <div className="glass-card-subtle rounded-2xl p-4 flex flex-col justify-between">
                      <span className="text-sm font-semibold text-[#3D4F70]">Peluang Hujan</span>
                      <RainGauge percent={rainChance} />
                    </div>
                    <div className="glass-card-subtle rounded-2xl p-4 flex flex-col justify-between gap-2">
                      <span className="text-sm font-semibold text-[#3D4F70]">Angin & UV</span>
                      <div className="text-xl font-display font-semibold">{cur.wind_speed} km/jam</div>
                      <div className="text-sm text-[#3D4F70]">Indeks UV: {cur.uv_index ?? "-"}</div>
                    </div>
                    <div className="glass-card-subtle rounded-2xl p-4 flex flex-col justify-between">
                      <span className="text-sm font-semibold text-[#3D4F70]">Terasa Seperti</span>
                      <div className="text-2xl font-display font-semibold tabular-nums">
                        {formatTemp(cur.apparent_temperature, unit)}
                      </div>
                    </div>
                    <div className="glass-card-subtle rounded-2xl p-4 flex flex-col justify-between">
                      <span className="text-sm font-semibold text-[#3D4F70]">Matahari</span>
                      <SunArc sunrise={today?.sunrise} sunset={today?.sunset} currentTime={cur.time} />
                    </div>
                  </div>
                </section>
              ) : (
                <section className="lg:col-span-7 glass-card rounded-3xl p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold">Prakiraan 7 Hari</h2>
                    <span className="text-xs text-[#3D4F70]">Suhu Maks / Min</span>
                  </div>
                  <div className="flex flex-col gap-2.5 flex-1 justify-between">
                    {weather.daily.map((d) => {
                      const di = weatherInfo(d.weather_code);
                      return (
                        <div
                          key={d.date}
                          className="glass-card-subtle rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3"
                        >
                          <span className="text-sm font-semibold w-24 shrink-0">{dayName(d.date)}</span>
                          <div className="flex items-center gap-2 text-xs text-[#3D4F70] min-w-0">
                            <span className="material-symbols-outlined text-xl text-[#175CD3]">
                              {di.icon}
                            </span>
                            <span className="truncate">{di.label}</span>
                          </div>
                          <span className="text-xs font-mono font-semibold tabular-nums shrink-0">
                            {Math.round(d.temp_max)}° / {Math.round(d.temp_min)}°
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>

            {user && (
              <section className="glass-card rounded-3xl p-6 flex flex-col gap-3">
                <h2 className="text-xl font-semibold">Prakiraan 24 Jam</h2>
                <HourlyChart hourly={weather.hourly} unit={unit} />
              </section>
            )}

            {user && (
              <section className="glass-card rounded-3xl p-6 flex flex-col gap-4">
                <h2 className="text-xl font-semibold">Prakiraan 7 Hari</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {weather.daily.map((d) => {
                    const di = weatherInfo(d.weather_code);
                    return (
                      <div
                        key={d.date}
                        className="glass-card-subtle rounded-2xl p-3 flex flex-col items-center gap-2 text-center"
                      >
                        <span className="text-sm font-semibold">{dayName(d.date)}</span>
                        <span className="material-symbols-outlined text-3xl text-[#175CD3]">{di.icon}</span>
                        <span className="text-xs text-[#3D4F70]">{di.label}</span>
                        <span className="text-xs font-mono font-semibold">
                          {formatTemp(d.temp_max, unit)} / {formatTemp(d.temp_min, unit)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {user && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 flex flex-col gap-6">
                  <section className="glass-card rounded-3xl p-6 flex flex-col gap-3">
                    <div className="flex justify-between items-center">
                      <h2 className="text-lg font-semibold">Kota Favorit</h2>
                      <Link to="/favorit" className="text-sm font-semibold text-[#175CD3]">
                        Kelola
                      </Link>
                    </div>
                    {favs.length === 0 ? (
                      <div className="glass-card-subtle rounded-xl p-4 flex items-center justify-between gap-3">
                        <p className="text-sm text-[#3D4F70]">Belum ada kota favorit. Yuk tambahkan!</p>
                        <Link to="/favorit" className="text-xs font-semibold text-[#175CD3] shrink-0">
                          + Tambah
                        </Link>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {favs.slice(0, 4).map((f) => {
                          const fw = favWeather[f.city];
                          const fi = fw ? weatherInfo(fw.weather_code) : null;
                          return (
                            <button
                              key={f.id}
                              onClick={() => loadWeather(f.city)}
                              className="glass-card-subtle rounded-2xl p-3 text-left hover:bg-[#DCE9FF] cursor-pointer flex flex-col gap-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold truncate">{f.city}</span>
                                {fw && (
                                  <span className="material-symbols-outlined text-lg text-[#175CD3]">
                                    {fi.icon}
                                  </span>
                                )}
                              </div>
                              {fw ? (
                                <div className="flex items-center justify-between text-xs text-[#3D4F70]">
                                  <span className="font-display font-bold text-base text-[#0F1E3D]">
                                    {formatTemp(fw.temperature, unit)}
                                  </span>
                                  <span>
                                    {fi.label} · {fw.humidity}%
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xs text-[#3D4F70]">Data tidak tersedia</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="glass-card rounded-3xl p-6 flex flex-col gap-2">
                    <h2 className="text-lg font-semibold">Indeks Aktivitas</h2>
                    <div className="glass-card-subtle rounded-xl px-3 py-2 flex justify-between text-sm">
                      <span>Jemur pakaian</span>
                      <span className="font-semibold text-[#0B357A]">
                        {rainChance > 50 ? "Kurang ideal" : "Cocok"}
                      </span>
                    </div>
                    <div className="glass-card-subtle rounded-xl px-3 py-2 flex justify-between text-sm">
                      <span>Olahraga luar</span>
                      <span className="font-semibold text-[#0B357A]">
                        {rainChance > 60 ? "Sebaiknya di dalam" : "Cukup nyaman"}
                      </span>
                    </div>
                    <div className="glass-card-subtle rounded-xl px-3 py-2 flex justify-between text-sm">
                      <span>Bawa payung</span>
                      <span className="font-semibold text-[#0B357A]">
                        {rainChance >= 50 ? "Perlu dibawa" : "Tidak perlu"}
                      </span>
                    </div>
                  </section>
                </div>

                <section className="lg:col-span-7 glass-card rounded-3xl p-6 flex flex-col gap-3">
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-semibold">Notifikasi Terbaru</h2>
                    <Link to="/notifikasi" className="text-sm font-semibold text-[#175CD3]">
                      Lihat semua
                    </Link>
                  </div>
                  {notifs.length === 0 ? (
                    <p className="text-sm text-[#3D4F70]">Belum ada notifikasi cuaca.</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {notifs.map((n) => {
                        const st = notifStyle(n.message);
                        return (
                          <div key={n.id} className={`rounded-xl p-3 flex justify-between gap-3 ${st.cls}`}>
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="material-symbols-outlined text-lg mt-0.5 shrink-0">
                                {st.icon}
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold">{n.city}</p>
                                <p className="text-xs">{n.message}</p>
                              </div>
                            </div>
                            <span className="text-xs font-mono shrink-0">
                              {formatTime(n.created_at)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}
