require("dotenv").config();
const app = require("./app");
const { initDb } = require("./models/db");
const { startConsumer } = require("./clients/rabbitConsumer");
const { startWeatherScheduler } = require("./services/schedulerService");
const { logJson } = require("./logger");

const PORT = process.env.PORT || process.env.SUBSCRIPTION_SERVICE_PORT || 3002;

initDb()
  .then(() => {
    app.listen(PORT, () => logJson("INFO", `Subscription service berjalan di port ${PORT}`));
    startConsumer();
    startWeatherScheduler();
  })
  .catch((err) => {
    logJson("ERROR", "Gagal inisialisasi database", "-", { error: err.message });
    process.exit(1);
  });
