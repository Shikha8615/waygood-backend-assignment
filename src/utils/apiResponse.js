/**
 * Standardised API response helpers.
 * Every endpoint should use these so the client always gets a consistent shape:
 * { success, message, data, meta }
 */

const sendSuccess = (res, data = null, message = "Success", statusCode = 200, meta = {}) =>
  res.status(statusCode).json({ success: true, message, data, ...(Object.keys(meta).length && { meta }) });

const sendError = (res, message = "Something went wrong", statusCode = 500, errors = null) =>
  res.status(statusCode).json({ success: false, message, ...(errors && { errors }) });

const paginationMeta = (total, page, limit) => ({
  total,
  page: Number(page),
  limit: Number(limit),
  totalPages: Math.ceil(total / limit),
});

module.exports = { sendSuccess, sendError, paginationMeta };
