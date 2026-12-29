import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { notifStyle } from "../components/WeatherVisuals";

export default function NotificationsPage({ user, showToast }) {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);

  async function loadNotifications() {
    try {
      const res = await api.getNotifications();
      setItems(res.data || []);
    } catch (err) {
      if (err.status >= 500) showToast("error", err.message);
    }
  }

  useEffect(() => {
    if (!user) return navigate("/masuk");
    loadNotifications();
    const timer = setInterval(loadNotifications, 15000);
    return () => clearInterval(timer);
  }, [user]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Notifikasi Cuaca</h1>
        <button
          onClick={loadNotifications}
          className="px-4 py-2 rounded-xl glass-card text-sm font-semibold hover:bg-[#DCE9FF] cursor-pointer"
        >
          Muat Ulang
        </button>
      </div>

      <section className="glass-card rounded-3xl p-6 flex flex-col gap-3">
        {items.length === 0 ? (
          <p className="text-sm text-[#3D4F70]">Belum ada notifikasi.</p>
        ) : (
          items.map((n) => {
            const st = notifStyle(n.message);
            return (
              <div key={n.id} className={`rounded-xl p-4 flex justify-between gap-4 ${st.cls}`}>
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-xl mt-0.5">{st.icon}</span>
                  <div>
                    <p className="font-semibold text-sm">{n.city}</p>
                    <p className="text-sm">{n.message}</p>
                  </div>
                </div>
                <span className="text-xs font-mono shrink-0">
                  {new Date(n.created_at).toLocaleString("id-ID")}
                </span>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
