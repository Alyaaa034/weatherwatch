const { forwardRequest } = require("../clients/proxyClient");

const WEATHER_URL = process.env.WEATHER_SERVICE_URL || "http://weather-service:3001";
const SUB_URL = process.env.SUBSCRIPTION_SERVICE_URL || "http://subscription-service:3002";

function health(req, res) {
  res.json({ status: "ok", service: "gateway" });
}

function proxyWeather(req, res) {
  const targetPath = req.originalUrl.replace(/^\/api/, "");
  return forwardRequest(`${WEATHER_URL}${targetPath}`, req, res);
}

function proxySubscription(req, res) {
  const targetPath = req.originalUrl.replace(/^\/api/, "");
  return forwardRequest(`${SUB_URL}${targetPath}`, req, res);
}

module.exports = { health, proxyWeather, proxySubscription };
