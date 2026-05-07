const router = require("express").Router();
const cacheMiddleware = require("../middleware/cache");
const { getUniversities, getUniversity, getUniversityPrograms } = require("../controllers/universityController");

router.get("/",           cacheMiddleware(600), getUniversities);
router.get("/:id",        cacheMiddleware(600), getUniversity);
router.get("/:id/programs", cacheMiddleware(300), getUniversityPrograms);

module.exports = router;
