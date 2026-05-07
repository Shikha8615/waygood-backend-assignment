const Program = require("../models/Program");
const { sendSuccess, sendError, paginationMeta } = require("../utils/apiResponse");

/** GET /api/programs */
const getPrograms = async (req, res) => {
  try {
    const {
      page = 1, limit = 10,
      country, fieldOfStudy, intake, degree,
      minFee, maxFee,
      minIelts, maxIelts,
      sortBy = "tuitionFee", order = "asc",
    } = req.query;

    const filter = {};
    if (country)      filter.country      = new RegExp(country, "i");
    if (fieldOfStudy) filter.fieldOfStudy = new RegExp(fieldOfStudy, "i");
    if (intake)       filter.intake       = { $in: [intake] };
    if (degree)       filter.degree       = degree;

    if (minFee || maxFee) {
      filter.tuitionFee = {};
      if (minFee) filter.tuitionFee.$gte = Number(minFee);
      if (maxFee) filter.tuitionFee.$lte = Number(maxFee);
    }

    if (minIelts || maxIelts) {
      filter.ieltsRequirement = {};
      if (minIelts) filter.ieltsRequirement.$gte = Number(minIelts);
      if (maxIelts) filter.ieltsRequirement.$lte = Number(maxIelts);
    }

    const skip = (Number(page) - 1) * Number(limit);
    const sortDir = order === "desc" ? -1 : 1;

    const [programs, total] = await Promise.all([
      Program.find(filter)
        .populate("university", "name country ranking")
        .sort({ [sortBy]: sortDir })
        .skip(skip)
        .limit(Number(limit)),
      Program.countDocuments(filter),
    ]);

    sendSuccess(res, programs, "Programs fetched", 200, paginationMeta(total, page, limit));
  } catch (err) {
    sendError(res, err.message);
  }
};

/** GET /api/programs/:id */
const getProgram = async (req, res) => {
  try {
    const program = await Program.findById(req.params.id).populate("university");
    if (!program) return sendError(res, "Program not found", 404);
    sendSuccess(res, program);
  } catch (err) {
    sendError(res, err.message);
  }
};

module.exports = { getPrograms, getProgram };
