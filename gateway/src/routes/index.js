const express = require("express");
const jwt = require("jsonwebtoken");
const { logJson } = require("../logger");
const ctrl = require("../controllers/gatewayController");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

function verifyJwt(req, res, next) {
  const auth = req.header("Authorization") || "";
  if (!auth.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Silakan login terlebih dahulu" });
  }

  try {
    const payload = jwt.verify(auth.slice(7), JWT_SECRET);
    req.userId = payload.id;
    next();
  } catch (err) {
    logJson("WARN", "Verifikasi JWT gagal", req.requestId);
    return res.status(401).json({ message: "Sesi login tidak valid atau kedaluwarsa" });
  }
}

router.get("/health", ctrl.health);

router.get("/api/weather", ctrl.proxyWeather);
router.post("/api/weather/refresh", ctrl.proxyWeather);

router.use("/api/auth", ctrl.proxySubscription);

router.use("/api/favorites", verifyJwt, ctrl.proxySubscription);
router.use("/api/subscriptions", verifyJwt, ctrl.proxySubscription);
router.use("/api/notifications", verifyJwt, ctrl.proxySubscription);
router.use("/api/profile", verifyJwt, ctrl.proxySubscription);

module.exports = router;
