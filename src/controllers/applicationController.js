const Application = require("../models/Application");
const Program = require("../models/Program");
const cacheClient = require("../config/cache");
const { sendSuccess, sendError, paginationMeta } = require("../utils/apiResponse");

/** POST /api/applications  – student applies to a program */
const createApplication = async (req, res) => {
  try {
    const { programId } = req.body;

    const program = await Program.findById(programId);
    if (!program) return sendError(res, "Program not found", 404);

    // Prevent duplicates (index will also catch race conditions)
    const exists = await Application.findOne({ student: req.user._id, program: programId });
    if (exists) return sendError(res, "You have already applied to this program", 409);

    const application = await Application.create({
      student: req.user._id,
      program:  programId,
      status:   "Applied",
      statusHistory: [{ status: "Applied", changedBy: req.user._id, note: "Initial application" }],
    });

    await application.populate("program", "name degree university country tuitionFee");
    await cacheClient.del(`cache:/api/applications?student=${req.user._id}`);

    sendSuccess(res, application, "Application submitted", 201);
  } catch (err) {
    if (err.code === 11000) return sendError(res, "Duplicate application", 409);
    sendError(res, err.message);
  }
};

/** GET /api/applications  – student sees own; admin/counselor sees all */
const getApplications = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const filter = {};
    if (req.user.role === "student") filter.student = req.user._id;
    if (status) filter.status = status;

    const [applications, total] = await Promise.all([
      Application.find(filter)
        .populate("program", "name degree country tuitionFee university")
        .populate("student", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Application.countDocuments(filter),
    ]);

    sendSuccess(res, applications, "Applications fetched", 200, paginationMeta(total, page, limit));
  } catch (err) {
    sendError(res, err.message);
  }
};

/** GET /api/applications/:id */
const getApplication = async (req, res) => {
  try {
    const app = await Application.findById(req.params.id)
      .populate("program")
      .populate("student", "name email");

    if (!app) return sendError(res, "Application not found", 404);

    // Students can only see their own applications
    if (req.user.role === "student" && app.student._id.toString() !== req.user._id.toString())
      return sendError(res, "Not authorised", 403);

    sendSuccess(res, app);
  } catch (err) {
    sendError(res, err.message);
  }
};

/** PATCH /api/applications/:id/status  – counselor/admin updates status */
const updateStatus = async (req, res) => {
  try {
    const { status, note } = req.body;

    const app = await Application.findById(req.params.id);
    if (!app) return sendError(res, "Application not found", 404);

    if (!app.canTransitionTo(status)) {
      return sendError(
        res,
        `Invalid transition: '${app.status}' → '${status}'. Allowed: ${Application.VALID_TRANSITIONS[app.status].join(", ") || "none"}`,
        422
      );
    }

    app.status = status;
    app.statusHistory.push({ status, changedBy: req.user._id, note });
    await app.save();

    sendSuccess(res, app, "Status updated");
  } catch (err) {
    sendError(res, err.message);
  }
};

/** DELETE /api/applications/:id  – student withdraws */
const withdrawApplication = async (req, res) => {
  try {
    const app = await Application.findById(req.params.id);
    if (!app) return sendError(res, "Application not found", 404);

    if (app.student.toString() !== req.user._id.toString())
      return sendError(res, "Not authorised", 403);

    if (!app.canTransitionTo("Withdrawn"))
      return sendError(res, `Cannot withdraw from status '${app.status}'`, 422);

    app.status = "Withdrawn";
    app.statusHistory.push({ status: "Withdrawn", changedBy: req.user._id, note: "Withdrawn by student" });
    await app.save();

    sendSuccess(res, app, "Application withdrawn");
  } catch (err) {
    sendError(res, err.message);
  }
};

module.exports = { createApplication, getApplications, getApplication, updateStatus, withdrawApplication };
