const crypto = require("crypto");
const { logJson } = require("../logger");
const { listDistinctSubscribedCities } = require("../models/subscriptionModel");
const { refreshCityWeather } = require("../clients/weatherClient");

function startWeatherScheduler() {
  const minutes = Number(process.env.REFRESH_INTERVAL_MINUTES) || 15;
  const intervalMs = minutes * 60 * 1000;
  let isRunning = false;

  logJson("INFO", `Penjadwal pembaruan cuaca aktif setiap ${minutes} menit`);

  setInterval(async () => {
    if (isRunning) {
      logJson("WARN", "Putaran penjadwal sebelumnya belum selesai, dilewati");
      return;
    }

    isRunning = true;
    const requestId = `sched-${crypto.randomBytes(4).toString("hex")}`;
    try {
      const cities = await listDistinctSubscribedCities();
      if (cities.length > 0) {
        logJson("INFO", "Memulai refresh otomatis kota langganan", requestId, {
          total_cities: cities.length,
        });
      }
      for (const row of cities) {
        await refreshCityWeather(row.city, requestId);
      }
    } catch (err) {
      logJson("ERROR", "Gagal menjalankan penjadwal refresh cuaca", requestId, {
        error: err.message,
      });
    } finally {
      isRunning = false;
    }
  }, intervalMs);
}

module.exports = { startWeatherScheduler };
