const { BulkBatch, sequelize } = require('../models');
const { NotFoundError } = require('../utils/errors');

class BulkBatchRepository {
  async create(data, transaction = null) {
    return BulkBatch.create(data, { transaction });
  }

  async findById(id) {
    const batch = await BulkBatch.findByPk(id);
    if (!batch) throw new NotFoundError('BulkBatch', id);
    return batch;
  }

  async findByBatchId(batchId) {
    const batch = await BulkBatch.findOne({ where: { batch_id: batchId } });
    if (!batch) throw new NotFoundError('BulkBatch', batchId);
    return batch;
  }

  /**
   * Thread-safe atomic increment of batch counters.
   * Uses SQL-level increment to avoid race conditions when multiple
   * workers update the same batch simultaneously.
   */
  async incrementCounters(batchId, { succeeded = 0, failed = 0 }) {
    const updates = {
      processed: sequelize.literal('processed + 1'),
    };
    if (succeeded) updates.succeeded = sequelize.literal(`succeeded + ${succeeded}`);
    if (failed) updates.failed = sequelize.literal(`failed + ${failed}`);

    await BulkBatch.update(updates, { where: { batch_id: batchId } });
  }

  /**
   * Append a per-order result to the batch results JSONB array.
   * Uses PostgreSQL JSONB append to avoid full-read-modify-write.
   */
  async appendResult(batchId, result) {
    await sequelize.query(
      `UPDATE bulk_batches
       SET results = results || :newResult::jsonb,
           updated_at = NOW()
       WHERE batch_id = :batchId`,
      {
        replacements: {
          batchId,
          newResult: JSON.stringify([result]),
        },
        type: sequelize.QueryTypes.UPDATE,
      },
    );
  }

  /**
   * Finalize batch status based on succeeded/failed counts.
   * Called by the worker after processing the last order in a batch.
   */
  async finalize(batchId) {
    const batch = await this.findByBatchId(batchId);

    let finalStatus;
    if (batch.failed === 0) finalStatus = 'COMPLETED';
    else if (batch.succeeded === 0) finalStatus = 'FAILED';
    else finalStatus = 'PARTIAL';

    await batch.update({ status: finalStatus });
    return batch;
  }

  async updateStatus(batchId, status) {
    await BulkBatch.update({ status }, { where: { batch_id: batchId } });
  }
}

module.exports = new BulkBatchRepository();
