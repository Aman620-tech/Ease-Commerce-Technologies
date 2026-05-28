const { Queue } = require('bullmq');
const { createRedisConnection } = require('../config/redis');
const logger = require('../config/logger');

const QUEUE_NAME = 'bulk-order-processing';
let queue = null;


function getBulkOrderQueue() {
  if (queue) return queue;

  queue = new Queue(QUEUE_NAME, {
    connection: createRedisConnection(),
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: { count: 1000, age: 24 * 3600 },
      removeOnFail: { count: 500, age: 7 * 24 * 3600 },
    },
  });

  queue.on('error', (err) => {
    logger.error('BulkOrder queue error', { error: err.message });
  });

  logger.info(`BullMQ queue '${QUEUE_NAME}' initialized`);
  return queue;
}

async function closeQueue() {
  if (queue) {
    await queue.close();
    queue = null;
  }
}

module.exports = { getBulkOrderQueue, closeQueue, QUEUE_NAME };
