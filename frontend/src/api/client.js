const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export function getAuth() {
  const token = localStorage.getItem("ww_token");
  const rawUser = localStorage.getItem("ww_user");
  return { token, user: rawUser ? JSON.parse(rawUser) : null };
}

export function saveAuth(token, user) {
  localStorage.setItem("ww_token", token);
  localStorage.setItem("ww_user", JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem("ww_token");
  localStorage.removeItem("ww_user");
}

async function request(path, options = {}) {
  const { token } = getAuth();
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    const err = new Error("Server tidak bisa dihubungi");
    err.status = 503;
    err.errors = {};
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || "Terjadi kesalahan");
    err.status = res.status;
    err.errors = data.errors || {};
    throw err;
  }
  return data;
}

export const api = {
  getWeather: (city) => request(`/api/weather?city=${encodeURIComponent(city)}`),
  refreshWeather: (city) =>
    request("/api/weather/refresh", { method: "POST", body: JSON.stringify({ city }) }),
  login: (body) => request("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),
  register: (body) =>
    request("/api/auth/register", { method: "POST", body: JSON.stringify({ ...body }) }),
  resendVerify: (email) =>
    request("/api/auth/resend", { method: "POST", body: JSON.stringify({ email }) }),
  getFavorites: () => request("/api/favorites"),
  addFavorite: (city) =>
    request("/api/favorites", { method: "POST", body: JSON.stringify({ city }) }),
  deleteFavorite: (id) => request(`/api/favorites/${id}`, { method: "DELETE" }),
  getSubscriptions: () => request("/api/subscriptions"),
  addSubscription: (city) =>
    request("/api/subscriptions", { method: "POST", body: JSON.stringify({ city }) }),
  deleteSubscription: (id) => request(`/api/subscriptions/${id}`, { method: "DELETE" }),
  getNotifications: () => request("/api/notifications"),
  getProfile: () => request("/api/profile"),
  updateProfile: (name) =>
    request("/api/profile", { method: "PUT", body: JSON.stringify({ name }) }),
  changePassword: (body) =>
    request("/api/profile/password", { method: "PUT", body: JSON.stringify(body) }),
};
