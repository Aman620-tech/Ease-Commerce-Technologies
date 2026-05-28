const { Worker } = require('bullmq');
const { createRedisConnection } = require('../config/redis');
const orderService = require('../services/orderService');
const bulkBatchRepository = require('../repositories/bulkBatchRepository');
const env = require('../config/env');
const logger = require('../config/logger');
const { QUEUE_NAME } = require('../queues/bulkOrderQueue');

let worker = null;

function startBulkOrderWorker() {
  if (worker) return worker;

  worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      const { orderData, batchId, batchDbId } = job.data;
      const { internal_order_id } = orderData;

      logger.info('Processing bulk order job', {
        jobId: job.id,
        internalOrderId: internal_order_id,
        batchId,
        attempt: job.attemptsMade + 1,
      });

      let success = false;
      let orderId = null;
      let errorMessage = null;

      try {
        const result = await orderService.createOrder(orderData);
        success = result.order.status !== 'FAILED';
        orderId = result.order.id;

        if (!success) {
          errorMessage = result.order.error_details?.message || 'Courier rejected order';
        }
      } catch (err) {
        logger.error('Bulk order job failed', {
          jobId: job.id,
          internalOrderId: internal_order_id,
          batchId,
          error: err.message,
          attempt: job.attemptsMade + 1,
        });

        throw err;
      }

      await bulkBatchRepository.incrementCounters(batchId, {
        succeeded: success ? 1 : 0,
        failed: success ? 0 : 1,
      });

      await bulkBatchRepository.appendResult(batchId, {
        internal_order_id,
        success,
        ...(orderId && { order_id: orderId }),
        ...(errorMessage && { error: errorMessage }),
      });

      const batch = await bulkBatchRepository.findByBatchId(batchId);
      if (batch.processed >= batch.total_orders) {
        await bulkBatchRepository.finalize(batchId);
        logger.info(`Batch ${batchId} completed`, {
          succeeded: batch.succeeded,
          failed: batch.failed,
        });
      }

      return { success, orderId };
    },
    {
      connection: createRedisConnection(),
      concurrency: env.BULK_QUEUE.CONCURRENCY,
      limiter: {
        max: 20,
        duration: 1000,
      },
    },
  );

  worker.on('completed', (job, result) => {
    logger.info('Bulk order job completed', {
      jobId: job.id,
      internalOrderId: job.data.orderData?.internal_order_id,
      success: result.success,
    });
  });

  worker.on('failed', (job, err) => {
    logger.error('Bulk order job permanently failed', {
      jobId: job.id,
      internalOrderId: job.data.orderData?.internal_order_id,
      batchId: job.data.batchId,
      error: err.message,
      attempts: job.attemptsMade,
    });

    if (job.attemptsMade >= (job.opts.attempts || 3)) {
      const { batchId, orderData } = job.data;
      bulkBatchRepository.incrementCounters(batchId, { failed: 1 }).catch(() => {});
      bulkBatchRepository.appendResult(batchId, {
        internal_order_id: orderData.internal_order_id,
        success: false,
        error: `Job exhausted retries: ${err.message}`,
      }).catch(() => {});
    }
  });

  worker.on('error', (err) => {
    logger.error('BullMQ worker error', { error: err.message });
  });

  logger.info(`BulkOrder worker started (concurrency: ${env.BULK_QUEUE.CONCURRENCY})`);
  return worker;
}

async function stopBulkOrderWorker() {
  if (worker) {
    await worker.close();
    worker = null;
    logger.info('BulkOrder worker stopped');
  }
}

module.exports = { startBulkOrderWorker, stopBulkOrderWorker };
