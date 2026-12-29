import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { api, clearAuth, getAuth, saveAuth } from "./api/client";
import ConfirmDialog from "./components/ConfirmDialog";
import Layout from "./components/Layout";
import AuthPage from "./pages/AuthPage";
import FavoritesPage from "./pages/FavoritesPage";
import HomePage from "./pages/HomePage";
import NotificationsPage from "./pages/NotificationsPage";
import ProfilePage from "./pages/ProfilePage";

export default function App() {
  const [user, setUser] = useState(() => getAuth().user);
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false });
  const toastTimer = useRef(null);
  const lastNotifIdRef = useRef(null);

  useEffect(() => {
    lastNotifIdRef.current = null;
    if (!user) return;

    async function pollNotifications() {
      try {
        const res = await api.getNotifications();
        const rows = res.data || [];
        const maxId = rows.reduce((m, r) => (r.id > m ? r.id : m), 0);

        if (lastNotifIdRef.current === null) {
          lastNotifIdRef.current = maxId;
          return;
        }

        const fresh = rows.filter((r) => r.id > lastNotifIdRef.current);
        if (maxId > lastNotifIdRef.current) lastNotifIdRef.current = maxId;

        const alert = fresh.find(
          (r) => r.message?.startsWith("Waspada hujan") || r.message?.startsWith("Cuaca panas")
        );
        if (alert) {
          const type = alert.message.startsWith("Waspada hujan") ? "rain" : "heat";
          showToast(type, alert.message);
        }
      } catch {
        // Abaikan error polling latar belakang
      }
    }

    pollNotifications();
    const timer = setInterval(pollNotifications, 15000);
    return () => clearInterval(timer);
  }, [user]);

  function showToast(type, message) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ type, message });
    const duration = type === "rain" || type === "heat" ? 5000 : 3000;
    toastTimer.current = setTimeout(() => setToast(null), duration);
  }

  function askConfirm({ title, message, danger = false, onConfirm }) {
    setConfirmState({ open: true, title, message, danger, onConfirm });
  }

  function closeConfirm() {
    setConfirmState({ open: false });
  }

  function requestLogout() {
    askConfirm({
      title: "Keluar dari Akun",
      message: "Apakah Anda yakin ingin keluar dari WeatherWatch?",
      danger: true,
      onConfirm: () => {
        clearAuth();
        setUser(null);
        closeConfirm();
      },
    });
  }

  function handleUserUpdate(updatedUser) {
    const { token } = getAuth();
    if (token) saveAuth(token, updatedUser);
    setUser(updatedUser);
  }

  return (
    <BrowserRouter>
      <Layout
        user={user}
        onLogout={requestLogout}
        toast={toast}
        onCloseToast={() => setToast(null)}
      >
        <Routes>
          <Route
            path="/"
            element={<HomePage user={user} showToast={showToast} askConfirm={askConfirm} />}
          />
          <Route
            path="/masuk"
            element={<AuthPage onLoginSuccess={setUser} showToast={showToast} />}
          />
          <Route
            path="/favorit"
            element={<FavoritesPage user={user} showToast={showToast} askConfirm={askConfirm} />}
          />
          <Route
            path="/notifikasi"
            element={<NotificationsPage user={user} showToast={showToast} />}
          />
          <Route path="/profil" element={<ProfilePage user={user} onUserUpdate={handleUserUpdate} onLogout={requestLogout} showToast={showToast} />} />
        </Routes>
      </Layout>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        danger={confirmState.danger}
        onCancel={closeConfirm}
        onConfirm={async () => {
          const fn = confirmState.onConfirm;
          closeConfirm();
          if (fn) await fn();
        }}
      />
    </BrowserRouter>
  );
}
