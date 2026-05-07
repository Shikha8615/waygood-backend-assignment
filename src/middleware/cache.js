const cacheClient = require("../config/cache");

/**
 * Express middleware that caches GET responses.
 * Usage: router.get("/path", cacheMiddleware(300), handler)
 */
const cacheMiddleware = (ttl = 300) => async (req, res, next) => {
  if (req.method !== "GET") return next();

  const key = `cache:${req.originalUrl}`;
  const cached = await cacheClient.get(key);

  if (cached) {
    return res.status(200).json({ ...cached, _cached: true });
  }

  // Intercept res.json to store the response
  const originalJson = res.json.bind(res);
  res.json = async (body) => {
    if (res.statusCode === 200 && body?.success) {
      await cacheClient.set(key, body, ttl);
    }
    return originalJson(body);
  };

  next();
};

module.exports = cacheMiddleware;
