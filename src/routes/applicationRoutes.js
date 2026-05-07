const router = require("express").Router();
const { body, param } = require("express-validator");
const validate = require("../middleware/validate");
const { protect, authorize } = require("../middleware/auth");
const {
  createApplication, getApplications, getApplication,
  updateStatus, withdrawApplication,
} = require("../controllers/applicationController");

const Application = require("../models/Application");
const validStatuses = Object.keys(Application.VALID_TRANSITIONS || {});

router.use(protect);

router.post("/", [
  body("programId").isMongoId().withMessage("Valid programId required"),
], validate, createApplication);

router.get("/", getApplications);
router.get("/:id", [param("id").isMongoId()], validate, getApplication);

router.patch("/:id/status",
  authorize("counselor", "admin"),
  [
    param("id").isMongoId(),
    body("status").isIn(validStatuses).withMessage(`Status must be one of: ${validStatuses.join(", ")}`),
  ],
  validate,
  updateStatus
);

router.patch("/:id/withdraw", withdrawApplication);

module.exports = router;
