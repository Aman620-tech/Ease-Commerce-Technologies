const CourierRegistry = require('../couriers/CourierRegistry');
const orderRepository = require('../repositories/orderRepository');
const { TrackingHistory } = require('../models');
const { ConflictError, NotFoundError, AppError } = require('../utils/errors');
const logger = require('../config/logger');


class OrderService {


  async createOrder(orderData, userId = null) {
    const { courier_partner, internal_order_id } = orderData;
    console.log({ orderData })

    logger.info('Creating order', { internalOrderId: internal_order_id, courierPartner: courier_partner });

    const existing = await orderRepository.findByInternalOrderId(internal_order_id);
    if (existing) {
      logger.warn('Duplicate order submission', { internalOrderId: internal_order_id });
      return { order: existing, isDuplicate: true };
    }

    const adapter = CourierRegistry.get(courier_partner);

    const normalizedOrder = this._normalizeOrderPayload(orderData);

    const order = await orderRepository.create({
      internal_order_id,
      courier_partner,
      status: 'PENDING',
      sender: normalizedOrder.sender,
      receiver: normalizedOrder.receiver,
      package_details: normalizedOrder.package,
      metadata: orderData.metadata || {},
    });

    let courierResult;
    try {
      courierResult = await adapter.createOrder(normalizedOrder);
    } catch (err) {
      logger.error('Courier adapter threw unexpectedly', {
        orderId: order.id,
        courierPartner: courier_partner,
        error: err.message,
        stack: err.stack,
      });
      await orderRepository.markFailed(order.id, { message: err.message, type: 'ADAPTER_EXCEPTION' });
      throw new AppError('Courier integration error', 502, 'COURIER_ERROR');
    }

    if (courierResult.success) {
      await orderRepository.updateWithTracking(
        order.id,
        {
          status: 'CREATED',
          courier_order_id: courierResult.courierOrderId,
          awb_number: courierResult.awbNumber,
          request_payload: normalizedOrder,
          response_payload: courierResult.rawResponse,
        },
        {
          status: 'CREATED',
          courier_status: 'ORDER_CREATED',
          description: 'Order created with courier',
          courier_timestamp: new Date(),
          raw_payload: courierResult.rawResponse,
        },
      );

      logger.info('Order created successfully', {
        orderId: order.id,
        awb: courierResult.awbNumber,
        courierOrderId: courierResult.courierOrderId,
      });
    } else {
      await orderRepository.markFailed(order.id, courierResult.error);
      logger.error('Courier rejected order creation', {
        orderId: order.id,
        error: courierResult.error,
      });
    }

    const updatedOrder = await orderRepository.findById(order.id);
    return { order: updatedOrder, isDuplicate: false };
  }

  async trackShipment(orderId) {
    const order = await orderRepository.findById(orderId, { includeTracking: true });

    const adapter = CourierRegistry.get(order.courier_partner);

    const trackResult = await adapter.trackShipment(order.courier_order_id, order.awb_number);

    if (!trackResult.success) {
      logger.warn('Courier tracking failed', {
        orderId,
        error: trackResult.error,
      });
      return { order, trackingHistory: order.tracking_history, fromCache: true };
    }

    const existingStatuses = new Set(
      order.tracking_history.map((h) => `${h.status}:${h.courier_timestamp}`),
    );

    const newEvents = (trackResult.events || []).filter(
      (e) => !existingStatuses.has(`${e.status}:${e.timestamp}`),
    );

    for (const event of newEvents) {
      await TrackingHistory.create({
        order_id: orderId,
        status: event.status,
        courier_status: event.courierStatus,
        location: event.location,
        description: event.description,
        courier_timestamp: event.timestamp,
        raw_payload: trackResult.rawResponse,
      });
    }

    if (trackResult.status && trackResult.status !== order.status) {
      await orderRepository.update(orderId, { status: trackResult.status });
    }

    const refreshed = await orderRepository.findById(orderId, { includeTracking: true });
    return { order: refreshed, trackingHistory: refreshed.tracking_history, fromCache: false };
  }


  async cancelOrder(orderId, reason = 'Customer request') {
    const order = await orderRepository.findById(orderId);

    const terminalStatuses = ['DELIVERED', 'CANCELLED', 'RETURNED'];
    if (terminalStatuses.includes(order.status)) {
      throw new AppError(
        `Order cannot be cancelled. Current status: ${order.status}`,
        422,
        'ORDER_NOT_CANCELLABLE',
      );
    }

    const adapter = CourierRegistry.get(order.courier_partner);

    let cancelResult;
    try {
      cancelResult = await adapter.cancelOrder(order.courier_order_id, reason);
    } catch (err) {
      throw new AppError('Failed to cancel order with courier', 502, 'COURIER_ERROR');
    }

    if (!cancelResult.success) {
      throw new AppError(
        cancelResult.error?.message || 'Courier refused cancellation',
        422,
        'COURIER_CANCEL_FAILED',
      );
    }

    await orderRepository.markCancelled(orderId, reason);

    return orderRepository.findById(orderId);
  }


  async listOrders(filters) {
    return orderRepository.findAll(filters);
  }


  async getOrder(orderId) {
    return orderRepository.findById(orderId, { includeTracking: true });
  }

  _normalizeOrderPayload(data) {
    return {
      internalOrderId: data.internal_order_id,
      sender: {
        name: data.sender.name,
        phone: data.sender.phone,
        email: data.sender.email,
        address: {
          line1: data.sender.address.line1,
          line2: data.sender.address.line2,
          city: data.sender.address.city,
          state: data.sender.address.state,
          pincode: data.sender.address.pincode,
          country: data.sender.address.country || 'IN',
        },
      },
      receiver: {
        name: data.receiver.name,
        phone: data.receiver.phone,
        email: data.receiver.email,
        address: {
          line1: data.receiver.address.line1,
          line2: data.receiver.address.line2,
          city: data.receiver.address.city,
          state: data.receiver.address.state,
          pincode: data.receiver.address.pincode,
          country: data.receiver.address.country || 'IN',
        },
      },
      package: {
        weight: data.package?.weight,
        dimensions: data.package?.dimensions,
        declaredValue: data.package?.declared_value,
        itemsCount: data.package?.items_count,
        description: data.package?.description,
      },
      paymentMode: data.payment_mode || 'PREPAID',
      codAmount: data.cod_amount || 0,
      metadata: data.metadata || {},
    };
  }
}

module.exports = new OrderService();
