const router = require("express").Router();
const authController = require("../controllers/authController");
const { authenticate } = require("../middleware/authMiddleware");

router.get("/config", authController.config);
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/google", authController.googleLogin);
router.get("/me", authenticate, authController.me);
router.put("/me", authenticate, authController.updateMe);

module.exports = router;
