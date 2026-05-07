/**
 * Cache abstraction – uses Redis when REDIS_URL is set, falls back to
 * node-cache (in-process) otherwise. Both expose the same get/set/del API
 * so the rest of the code is transport-agnostic.
 */
const NodeCache = require("node-cache");
const logger = require("../utils/logger");

let client;

const localCache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

// Attempt Redis connection only if URL is provided
if (process.env.REDIS_URL) {
  try {
    const Redis = require("ioredis");
    const redis = new Redis(process.env.REDIS_URL, { lazyConnect: true });
    redis.on("connect", () => logger.info("Redis connected"));
    redis.on("error", (e) => logger.warn(`Redis error – falling back: ${e.message}`));
    client = {
      get: async (key) => {
        const val = await redis.get(key);
        return val ? JSON.parse(val) : null;
      },
      set: async (key, value, ttl = 300) => redis.setex(key, ttl, JSON.stringify(value)),
      del: async (key) => redis.del(key),
    };
  } catch {
    client = null;
  }
}

// Fallback: in-memory
if (!client) {
  client = {
    get: async (key) => localCache.get(key) ?? null,
    set: async (key, value, ttl = 300) => { localCache.set(key, value, ttl); },
    del: async (key) => { localCache.del(key); },
  };
}

module.exports = client;
