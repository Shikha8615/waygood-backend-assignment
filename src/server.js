require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const compression = require("compression");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const logger = require("./utils/logger");
const { sendError } = require("./utils/apiResponse");

const app = express();

// ── Security & utility middleware ─────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: "10kb" }));
app.use(morgan("dev"));

// Global rate limiter
app.use(
  rateLimit({
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
    max:      Number(process.env.RATE_LIMIT_MAX) || 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests, please try again later." },
  })
);

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/auth",            require("./routes/authRoutes"));
app.use("/api/universities",    require("./routes/universityRoutes"));
app.use("/api/programs",        require("./routes/programRoutes"));
app.use("/api/recommendations", require("./routes/recommendationRoutes"));
app.use("/api/applications",    require("./routes/applicationRoutes"));

// Health check
app.get("/health", (_, res) => res.json({ status: "ok", timestamp: new Date() }));

// 404 handler
app.use((req, res) => sendError(res, `Route ${req.originalUrl} not found`, 404));

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  logger.error(err);
  sendError(res, err.message || "Internal server error", err.statusCode || 500);
});

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => logger.info(`Server running on port ${PORT} [${process.env.NODE_ENV}]`));
});

module.exports = app; // for testing
