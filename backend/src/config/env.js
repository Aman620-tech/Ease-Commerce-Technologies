require('dotenv').config();

const env = {
  // ── App ──────────────────────────────────────────────────
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5000,
  API_VERSION: process.env.API_VERSION || 'v1',
  IS_PRODUCTION: process.env.NODE_ENV === 'production',
  IS_DEVELOPMENT: process.env.NODE_ENV === 'development',

  // ── Database ─────────────────────────────────────────────
  DB: {
    HOST: process.env.DB_HOST || 'localhost',
    PORT: parseInt(process.env.DB_PORT, 10) || 5432,
    NAME: process.env.DB_NAME || 'courier_platform',
    USER: process.env.DB_USER || 'postgres',
    PASSWORD: process.env.DB_PASSWORD || '',
    POOL: {
      MAX: parseInt(process.env.DB_POOL_MAX, 10) || 10,
      MIN: parseInt(process.env.DB_POOL_MIN, 10) || 2,
      ACQUIRE: parseInt(process.env.DB_POOL_ACQUIRE, 10) || 30000,
      IDLE: parseInt(process.env.DB_POOL_IDLE, 10) || 10000,
    },
  },

  // ── Redis ─────────────────────────────────────────────────
  REDIS: {
    HOST: process.env.REDIS_HOST || 'localhost',
    PORT: parseInt(process.env.REDIS_PORT, 10) || 6379,
    PASSWORD: process.env.REDIS_PASSWORD || undefined,
    DB: parseInt(process.env.REDIS_DB, 10) || 0,
  },

  // ── JWT ───────────────────────────────────────────────────
  JWT: {
    SECRET: process.env.JWT_SECRET || 'fallback_dev_secret_change_in_prod',
    EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
    REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret',
    REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  // ── Couriers ──────────────────────────────────────────────
  COURIERS: {
    urbanebolt: {
      BASE_URL: process.env.URBANEBOLT_BASE_URL || 'https://uat-api.urbanebolt.com',
      API_KEY: process.env.URBANEBOLT_API_KEY || '',
      CLIENT_ID: process.env.URBANEBOLT_CLIENT_ID || '',
      CLIENT_SECRET: process.env.URBANEBOLT_CLIENT_SECRET || '',
      TIMEOUT: parseInt(process.env.URBANEBOLT_TIMEOUT, 10) || 30000,
      RETRY_COUNT: parseInt(process.env.URBANEBOLT_RETRY_COUNT, 10) || 3,
      RETRY_DELAY: parseInt(process.env.URBANEBOLT_RETRY_DELAY, 10) || 1000,
    },
    mockcourier: {
      BASE_URL: process.env.MOCK_COURIER_BASE_URL || 'http://localhost:5001',
      API_KEY: process.env.MOCK_COURIER_API_KEY || 'mock_key',
      TIMEOUT: parseInt(process.env.MOCK_COURIER_TIMEOUT, 10) || 5000,
      RETRY_COUNT: parseInt(process.env.MOCK_COURIER_RETRY_COUNT, 10) || 2,
      RETRY_DELAY: parseInt(process.env.MOCK_COURIER_RETRY_DELAY, 10) || 500,
    },
  },

  // ── BullMQ ────────────────────────────────────────────────
  BULK_QUEUE: {
    CONCURRENCY: parseInt(process.env.BULK_QUEUE_CONCURRENCY, 10) || 10,
    MAX_RETRIES: parseInt(process.env.BULK_QUEUE_MAX_RETRIES, 10) || 3,
    BACKOFF_DELAY: parseInt(process.env.BULK_QUEUE_BACKOFF_DELAY, 10) || 2000,
  },

  // ── Rate Limiting ─────────────────────────────────────────
  RATE_LIMIT: {
    WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000,
    MAX: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
    BULK_MAX: parseInt(process.env.BULK_RATE_LIMIT_MAX, 10) || 10,
  },

  // ── Logging ───────────────────────────────────────────────
  LOG: {
    LEVEL: process.env.LOG_LEVEL || 'debug',
    DIR: process.env.LOG_DIR || 'logs',
  },

  // ── CORS ──────────────────────────────────────────────────
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
};

function validateEnv() {
  const required = [];

  if (env.IS_PRODUCTION) {
    required.push(
      ['JWT_SECRET', process.env.JWT_SECRET],
      ['JWT_REFRESH_SECRET', process.env.JWT_REFRESH_SECRET],
      ['DB_PASSWORD', process.env.DB_PASSWORD],
    );
  }

  const missing = required
    .filter(([, val]) => !val || val.includes('fallback'))
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

validateEnv();

module.exports = env;
