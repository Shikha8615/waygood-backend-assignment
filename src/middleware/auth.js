const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendError } = require("../utils/apiResponse");

/** Verify JWT and attach user to req */
const protect = async (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return sendError(res, "Not authorised – no token", 401);

  try {
    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-password");
    if (!req.user) return sendError(res, "User no longer exists", 401);
    next();
  } catch {
    return sendError(res, "Invalid or expired token", 401);
  }
};

/** Role-based access guard */
const authorize = (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role))
      return sendError(res, `Role '${req.user.role}' is not permitted here`, 403);
    next();
  };

module.exports = { protect, authorize };
