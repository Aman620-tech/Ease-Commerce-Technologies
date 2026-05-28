const { Op } = require('sequelize');
const { Order, TrackingHistory, sequelize } = require('../models');
const { NotFoundError, ConflictError } = require('../utils/errors');

/**
 * OrderRepository
 *
 * All database queries for Orders live here.
 * Services call this repo — they never import Sequelize models directly.
 * This makes it trivial to swap the ORM or DB without touching services.
 */
class OrderRepository {
  /**
   * Create a new order record within an optional transaction.
   */
  async create(data, transaction = null) {
    return Order.create(data, { transaction });
  }

  /**
   * Find an order by its primary UUID.
   * Throws NotFoundError if not found (fail-fast pattern).
   */
  async findById(id, options = {}) {
    const order = await Order.findByPk(id, {
      include: options.includeTracking
        ? [{ model: TrackingHistory, as: 'tracking_history', order: [['created_at', 'DESC']] }]
        : [],
    });

    if (!order) {
      throw new NotFoundError('Order', id);
    }
    return order;
  }

  /**
   * Find by the caller-supplied idempotency key.
   * Returns null if not found (used for idempotency checks).
   */
  async findByInternalOrderId(internalOrderId) {
    return Order.findOne({ where: { internal_order_id: internalOrderId } });
  }

  /**
   * Paginated, filtered list of orders.
   */
  async findAll({
    page = 1,
    limit = 20,
    status,
    courierPartner,
    sortBy = 'created_at',
    sortDir = 'DESC',
    fromDate,
    toDate,
    batchId,
    search,
  } = {}) {
    const where = {};

    if (status) where.status = status;
    if (courierPartner) where.courier_partner = courierPartner;
    if (batchId) where.batch_id = batchId;

    if (fromDate || toDate) {
      where.created_at = {};
      if (fromDate) where.created_at[Op.gte] = fromDate;
      if (toDate) where.created_at[Op.lte] = toDate;
    }

    if (search) {
      where[Op.or] = [
        { internal_order_id: { [Op.iLike]: `%${search}%` } },
        { awb_number: { [Op.iLike]: `%${search}%` } },
        { courier_order_id: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const offset = (page - 1) * limit;

    return Order.findAndCountAll({
      where,
      order: [[sortBy, sortDir.toUpperCase()]],
      limit: Number(limit),
      offset,
      // Never return full request/response payloads in list view — too heavy
      attributes: { exclude: ['request_payload', 'response_payload', 'error_details'] },
    });
  }

  /**
   * Update specific fields on an order.
   * Returns the refreshed order instance.
   */
  async update(id, data, transaction = null) {
    const order = await this.findById(id);
    await order.update(data, { transaction });
    return order;
  }

  /**
   * Atomically update order + append tracking event in one transaction.
   * Ensures the order status and its history are always in sync.
   */
  async updateWithTracking(id, orderData, trackingData) {
    return sequelize.transaction(async (t) => {
      const order = await this.update(id, orderData, t);
      await TrackingHistory.create({ order_id: id, ...trackingData }, { transaction: t });
      return order;
    });
  }

  /**
   * Check if an order with this internal_order_id already exists.
   * Used for bulk idempotency check before queueing.
   */
  async existsByInternalOrderId(internalOrderId) {
    const count = await Order.count({ where: { internal_order_id: internalOrderId } });
    return count > 0;
  }

  /**
   * Soft-cancel: update status to CANCELLED and add tracking event.
   */
  async markCancelled(id, reason = 'Customer request') {
    return this.updateWithTracking(
      id,
      { status: 'CANCELLED' },
      {
        status: 'CANCELLED',
        description: `Order cancelled: ${reason}`,
        courier_timestamp: new Date(),
      },
    );
  }

  /**
   * Mark order as FAILED and store error details for reconciliation.
   */
  async markFailed(id, errorDetails) {
    return this.update(id, {
      status: 'FAILED',
      error_details: errorDetails,
    });
  }
}

module.exports = new OrderRepository();
