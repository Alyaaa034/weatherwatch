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

module.exports = { resolveCity };
