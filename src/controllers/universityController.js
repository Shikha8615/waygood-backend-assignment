const University = require("../models/University");
const Program = require("../models/Program");
const { sendSuccess, sendError, paginationMeta } = require("../utils/apiResponse");

/** GET /api/universities */
const getUniversities = async (req, res) => {
  try {
    const {
      page = 1, limit = 10,
      country, search,
      sortBy = "ranking", order = "asc",
    } = req.query;

    const filter = {};
    if (country) filter.country = new RegExp(country, "i");
    if (search)  filter.$text = { $search: search };

    const skip = (Number(page) - 1) * Number(limit);
    const sortDir = order === "desc" ? -1 : 1;

    const [universities, total] = await Promise.all([
      University.find(filter).sort({ [sortBy]: sortDir }).skip(skip).limit(Number(limit)),
      University.countDocuments(filter),
    ]);

    sendSuccess(res, universities, "Universities fetched", 200,
      paginationMeta(total, page, limit));
  } catch (err) {
    sendError(res, err.message);
  }
};

/** GET /api/universities/:id */
const getUniversity = async (req, res) => {
  try {
    const university = await University.findById(req.params.id);
    if (!university) return sendError(res, "University not found", 404);
    sendSuccess(res, university);
  } catch (err) {
    sendError(res, err.message);
  }
};

/** GET /api/universities/:id/programs */
const getUniversityPrograms = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [programs, total] = await Promise.all([
      Program.find({ university: req.params.id }).skip(skip).limit(Number(limit)),
      Program.countDocuments({ university: req.params.id }),
    ]);

    sendSuccess(res, programs, "Programs fetched", 200, paginationMeta(total, page, limit));
  } catch (err) {
    sendError(res, err.message);
  }
};

module.exports = { getUniversities, getUniversity, getUniversityPrograms };
