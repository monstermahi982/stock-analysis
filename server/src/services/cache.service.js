import NodeCache from 'node-cache';

// In-memory cache instance with check period of 2 minutes
const cache = new NodeCache({ stdTTL: 300, checkperiod: 120 });

export const CacheService = {
  get: (key) => cache.get(key),
  set: (key, value, ttlSeconds) => cache.set(key, value, ttlSeconds),
  has: (key) => cache.has(key),
  del: (key) => cache.del(key),
  flush: () => cache.flushAll(),

  // Standard TTL helpers (in seconds)
  TTL: {
    STOCK_QUOTE: 300,       // 5 minutes
    STOCK_HISTORY: 3600,    // 1 hour
    STOCK_SEARCH: 600,      // 10 minutes
    MF_LIST: 86400,         // 24 hours
    MF_HISTORY: 86400,      // 24 hours
    MF_HOLDINGS: 604800     // 7 days
  }
};
