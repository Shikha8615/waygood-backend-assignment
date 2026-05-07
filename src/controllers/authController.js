const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendSuccess, sendError } = require("../utils/apiResponse");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

/** POST /api/auth/register */
const register = async (req, res) => {
  try {
    const { name, email, password, profile } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return sendError(res, "Email already registered", 409);

    const user = await User.create({ name, email, password, profile });
    const token = signToken(user._id);

    sendSuccess(res, { token, user: { id: user._id, name: user.name, email: user.email, role: user.role } },
      "Registration successful", 201);
  } catch (err) {
    sendError(res, err.message);
  }
};

/** POST /api/auth/login */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.matchPassword(password)))
      return sendError(res, "Invalid email or password", 401);

    const token = signToken(user._id);
    sendSuccess(res, { token, user: { id: user._id, name: user.name, email: user.email, role: user.role } },
      "Login successful");
  } catch (err) {
    sendError(res, err.message);
  }
};

/** GET /api/auth/me */
const getMe = async (req, res) => {
  sendSuccess(res, req.user);
};

/** PUT /api/auth/me */
const updateProfile = async (req, res) => {
  try {
    const { name, profile } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, profile },
      { new: true, runValidators: true }
    );
    sendSuccess(res, user, "Profile updated");
  } catch (err) {
    sendError(res, err.message);
  }
};

module.exports = { register, login, getMe, updateProfile };
