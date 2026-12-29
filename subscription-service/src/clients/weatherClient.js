const { logJson } = require("../logger");

const WEATHER_URL = process.env.WEATHER_SERVICE_URL || "http://localhost:3001";

async function resolveCity(city, requestId) {
  try {
    const res = await fetch(`${WEATHER_URL}/weather?city=${encodeURIComponent(city)}`, {
      headers: { "X-Request-ID": requestId },
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 404) {
      return { error: { status: 404, message: `Kota '${city}' tidak ditemukan` } };
    }
    if (!res.ok) {
      return { error: { status: 503, message: "weather-service sedang bermasalah" } };
    }
    const data = await res.json();
    return { cityName: data?.location?.name || city };
  } catch (err) {
    logJson("ERROR", "Gagal menghubungi weather-service", requestId, { error: err.message });
    return { error: { status: 503, message: "weather-service tidak dapat dihubungi" } };
  }
}

async function refreshCityWeather(city, requestId) {
  try {
    const res = await fetch(`${WEATHER_URL}/weather/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Request-ID": requestId },
      body: JSON.stringify({ city }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      logJson("WARN", "Refresh cuaca gagal", requestId, { city, status: res.status });
    }
  } catch (err) {
    logJson("WARN", "Gagal menghubungi weather-service saat refresh", requestId, {
      city,
      error: err.message,
    });
  }
}

module.exports = { resolveCity, refreshCityWeather };
