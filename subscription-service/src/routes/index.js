const express = require("express");
const authController = require("../controllers/authController");
const subController = require("../controllers/subscriptionController");
const profileController = require("../controllers/profileController");

const router = express.Router();

function requireUser(req, res, next) {
  const userId = Number(req.header("X-User-Id"));
  if (!userId || !Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ message: "Silakan login terlebih dahulu" });
  }
  req.userId = userId;
  next();
}

router.get("/health", subController.health);
router.post("/auth/register", authController.register);
router.post("/auth/login", authController.login);
router.get("/auth/verify", authController.verify);
router.post("/auth/resend", authController.resend);

router.get("/favorites", requireUser, subController.getFavorites);
router.post("/favorites", requireUser, subController.createFavorite);
router.delete("/favorites/:id", requireUser, subController.deleteFavorite);

router.get("/subscriptions", requireUser, subController.getSubscriptions);
router.post("/subscriptions", requireUser, subController.createSubscription);
router.delete("/subscriptions/:id", requireUser, subController.deleteSubscription);

router.get("/notifications", requireUser, subController.getNotifications);

router.get("/profile", requireUser, profileController.getProfile);
router.put("/profile", requireUser, profileController.updateProfile);
router.put("/profile/password", requireUser, profileController.changePassword);

module.exports = router;
