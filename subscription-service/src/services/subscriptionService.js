const { resolveCity, refreshCityWeather } = require("../clients/weatherClient");
const {
  listFavorites,
  insertFavorite,
  removeFavorite,
  listSubscriptions,
  insertSubscription,
  removeSubscription,
  listNotifications,
} = require("../models/subscriptionModel");

async function addFavorite(userId, cityInput, requestId) {
  const resolved = await resolveCity(cityInput, requestId);
  if (resolved.error) return resolved;
  const id = await insertFavorite(userId, resolved.cityName);
  return { id, city: resolved.cityName };
}

async function addSubscription(userId, cityInput, requestId) {
  const resolved = await resolveCity(cityInput, requestId);
  if (resolved.error) return resolved;
  const id = await insertSubscription(userId, resolved.cityName);
  refreshCityWeather(resolved.cityName, requestId);
  return { id, city: resolved.cityName };
}

module.exports = {
  listFavorites,
  addFavorite,
  removeFavorite,
  listSubscriptions,
  addSubscription,
  removeSubscription,
  listNotifications,
};
