const router = require("express").Router();
const { protect } = require("../middleware/auth");
const cacheMiddleware = require("../middleware/cache");
const { getRecommendations } = require("../controllers/recommendationController");

// Cache for 5 min; authenticated so cache key includes full URL (with query params)
router.get("/", protect, cacheMiddleware(300), getRecommendations);

module.exports = router;
