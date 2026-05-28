const orderService = require('../services/orderService');
const bulkOrderService = require('../services/bulkOrderService');
const { sendSuccess, sendCreated, sendPaginated } = require('../utils/response');
const { AppError } = require('../utils/errors');

class OrderController {

  async createOrder(req, res, next) {
    try {
      const { order, isDuplicate } = await orderService.createOrder(req.body, req.user?.id);

      if (order.status === 'FAILED') {
        return res.status(422).json({
          success: false,
          error: {
            code: 'COURIER_ORDER_FAILED',
            message: 'Courier rejected the order',
            details: order.error_details,
          },
          data: { order_id: order.id, internal_order_id: order.internal_order_id },
        });
      }

      const statusCode = isDuplicate ? 200 : 201;
      const message = isDuplicate
        ? 'Order already exists (idempotent)'
        : 'Order created successfully';

      return sendSuccess(res, this._formatOrder(order), statusCode, message);
    } catch (err) {
      next(err);
    }
  }

  // GET /api/v1/orders
  async listOrders(req, res, next) {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        courier_partner: courierPartner,
        sort_by: sortBy = 'created_at',
        sort_dir: sortDir = 'DESC',
        from_date: fromDate,
        to_date: toDate,
        search,
      } = req.query;

      const result = await orderService.listOrders({
        page,
        limit,
        status,
        courierPartner,
        sortBy,
        sortDir,
        fromDate,
        toDate,
        search,
      });

      return sendPaginated(
        res,
        { rows: result.rows.map(this._formatOrder), count: result.count },
        { page, limit },
      );
    } catch (err) {
      next(err);
    }
  }

  // GET /api/v1/orders/:order_id
  async getOrder(req, res, next) {
    try {
      const order = await orderService.getOrder(req.params.order_id);
      return sendSuccess(res, this._formatOrderWithTracking(order));
    } catch (err) {
      next(err);
    }
  }

  // GET /api/v1/orders/:order_id/track
  async trackOrder(req, res, next) {
    try {
      const { order, trackingHistory, fromCache } = await orderService.trackShipment(
        req.params.order_id,
      );

      return sendSuccess(res, {
        order_id: order.id,
        internal_order_id: order.internal_order_id,
        awb_number: order.awb_number,
        courier_partner: order.courier_partner,
        current_status: order.status,
        from_cache: fromCache,
        tracking_history: trackingHistory.map((h) => ({
          status: h.status,
          courier_status: h.courier_status,
          location: h.location,
          description: h.description,
          timestamp: h.courier_timestamp || h.created_at,
        })),
      });
    } catch (err) {
      next(err);
    }
  }

  // POST /api/v1/orders/:order_id/cancel
  async cancelOrder(req, res, next) {
    try {
      const order = await orderService.cancelOrder(
        req.params.order_id,
        req.body.reason,
      );
      return sendSuccess(res, this._formatOrder(order), 200, 'Order cancelled successfully');
    } catch (err) {
      next(err);
    }
  }

  // POST /api/v1/orders/bulk
  async createBulkOrders(req, res, next) {
    try {
      const { orders } = req.body;
      const result = await bulkOrderService.submitBatch(orders, req.user?.id);
      return sendCreated(res, result, 'Bulk order batch submitted');
    } catch (err) {
      next(err);
    }
  }

  // GET /api/v1/orders/batches/:batch_id
  async getBatchStatus(req, res, next) {
    try {
      const status = await bulkOrderService.getBatchStatus(req.params.batch_id);
      return sendSuccess(res, status);
    } catch (err) {
      next(err);
    }
  }

  // ── Private formatters (keep response shape consistent) ────────────────────
  _formatOrder(order) {
    return {
      id: order.id,
      internal_order_id: order.internal_order_id,
      courier_partner: order.courier_partner,
      courier_order_id: order.courier_order_id,
      awb_number: order.awb_number,
      status: order.status,
      sender: order.sender,
      receiver: order.receiver,
      package_details: order.package_details,
      metadata: order.metadata,
      created_at: order.created_at,
      updated_at: order.updated_at,
    };
  }

  _formatOrderWithTracking(order) {
    return {
      ...this._formatOrder(order),
      tracking_history: (order.tracking_history || []).map((h) => ({
        status: h.status,
        courier_status: h.courier_status,
        location: h.location,
        description: h.description,
        timestamp: h.courier_timestamp || h.created_at,
      })),
    };
  }
}

module.exports = new OrderController();
