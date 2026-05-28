const IORedis = require('ioredis');
const env = require('./env');
const logger = require('./logger');

let redisClient = null;

function getRedisClient() {
  if (redisClient) return redisClient;

  redisClient = new IORedis({
    host: env.REDIS.HOST,
    port: env.REDIS.PORT,
    password: env.REDIS.PASSWORD || undefined,
    db: env.REDIS.DB,
    maxRetriesPerRequest: null, 
    enableReadyCheck: false,    
    retryStrategy(times) {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
  });

  redisClient.on('connect', () => logger.info('Redis client connected'));
  redisClient.on('error', (err) => logger.error('Redis client error', { err: err.message }));
  redisClient.on('close', () => logger.warn('Redis connection closed'));

  return redisClient;
}

function createRedisConnection() {
  return new IORedis({
    host: env.REDIS.HOST,
    port: env.REDIS.PORT,
    password: env.REDIS.PASSWORD || undefined,
    db: env.REDIS.DB,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });
}

async function closeRedis() {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info('Redis client disconnected');
  }
}

module.exports = { getRedisClient, createRedisConnection, closeRedis };
