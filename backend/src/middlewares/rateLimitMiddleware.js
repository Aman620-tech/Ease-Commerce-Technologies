const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const standardLimiter = rateLimit({
  windowMs: env.RATE_LIMIT.WINDOW_MS,  
  max: env.RATE_LIMIT.MAX,              
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please try again later.',
    },
  },
  keyGenerator: (req) => req.user?.id || req.ip,
});

const bulkOrderLimiter = rateLimit({
  windowMs: env.RATE_LIMIT.WINDOW_MS,
  max: env.RATE_LIMIT.BULK_MAX, 
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Bulk order rate limit exceeded. Max 10 bulk submissions per 15 minutes.',
    },
  },
  keyGenerator: (req) => req.user?.id || req.ip,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_AUTH_ATTEMPTS',
      message: 'Too many login attempts. Please try again in 15 minutes.',
    },
  },
});

module.exports = { standardLimiter, bulkOrderLimiter, authLimiter };
