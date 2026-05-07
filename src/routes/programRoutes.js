const router = require("express").Router();
const cacheMiddleware = require("../middleware/cache");
const { getPrograms, getProgram } = require("../controllers/programController");

router.get("/",    cacheMiddleware(300), getPrograms);
router.get("/:id", cacheMiddleware(300), getProgram);

module.exports = router;
