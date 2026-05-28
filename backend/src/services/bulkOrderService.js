const { v4: uuidv4 } = require('uuid');
const bulkBatchRepository = require('../repositories/bulkBatchRepository');
const orderRepository = require('../repositories/orderRepository');
const { getBulkOrderQueue } = require('../queues/bulkOrderQueue');
const logger = require('../config/logger');

class BulkOrderService {

  async submitBatch(ordersData, userId = null) {
    // ── Deduplicate within the batch ─────────────────────────────────────────
    const seen = new Map();
    const duplicatesInBatch = [];
    const uniqueOrders = [];

    for (const order of ordersData) {
      if (seen.has(order.internal_order_id)) {
        duplicatesInBatch.push(order.internal_order_id);
      } else {
        seen.set(order.internal_order_id, true);
        uniqueOrders.push(order);
      }
    }

    // ── Check DB for already-existing orders (idempotency) ───────────────────
    const existingOrders = [];
    const toProcess = [];

    await Promise.all(
      uniqueOrders.map(async (order) => {
        const exists = await orderRepository.existsByInternalOrderId(order.internal_order_id);
        if (exists) {
          existingOrders.push(order.internal_order_id);
        } else {
          toProcess.push(order);
        }
      }),
    );

    const batchId = `BATCH-${Date.now()}-${uuidv4().slice(0, 6).toUpperCase()}`;

    // ── Create batch record ───────────────────────────────────────────────────
    const batch = await bulkBatchRepository.create({
      batch_id: batchId,
      total_orders: ordersData.length,
      processed: duplicatesInBatch.length + existingOrders.length,
      failed: duplicatesInBatch.length, 
      results: [
        ...duplicatesInBatch.map((id) => ({
          internal_order_id: id,
          success: false,
          error: 'Duplicate order_id within batch',
        })),
        ...existingOrders.map((id) => ({
          internal_order_id: id,
          success: false,
          error: 'Order already exists (idempotent rejection)',
        })),
      ],
      status: toProcess.length > 0 ? 'QUEUED' : 'PARTIAL',
      submitted_by: userId,
    });

    if (toProcess.length > 0) {
      const queue = getBulkOrderQueue();

      const jobs = toProcess.map((order) => ({
        name: 'process-order',
        data: {
          orderData: order,
          batchId,
          batchDbId: batch.id,
        },
        opts: {
          jobId: `order-${order.internal_order_id}`,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          removeOnComplete: { count: 100 },
          removeOnFail: { count: 50 },
        },
      }));

      await queue.addBulk(jobs);

      logger.info(`Bulk batch queued`, {
        batchId,
        totalOrders: ordersData.length,
        toProcess: toProcess.length,
        skipped: duplicatesInBatch.length + existingOrders.length,
      });
    }

    return {
      batch_id: batchId,
      total_orders: ordersData.length,
      queued: toProcess.length,
      skipped: duplicatesInBatch.length + existingOrders.length,
      status: batch.status,
      message: 'Batch accepted. Poll GET /api/v1/orders/batches/:batch_id for progress.',
    };
  }


  async getBatchStatus(batchId) {
    const batch = await bulkBatchRepository.findByBatchId(batchId);
    return {
      batch_id: batch.batch_id,
      status: batch.status,
      total_orders: batch.total_orders,
      processed: batch.processed,
      succeeded: batch.succeeded,
      failed: batch.failed,
      progress_percent: batch.total_orders > 0
        ? Math.round((batch.processed / batch.total_orders) * 100)
        : 0,
      results: batch.results,
      created_at: batch.created_at,
      updated_at: batch.updated_at,
    };
  }
}

module.exports = new BulkOrderService();
