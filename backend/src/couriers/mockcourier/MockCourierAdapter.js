const { v4: uuidv4 } = require('uuid');
const {
  CourierAdapter,
  CourierOrderResult,
  CourierTrackResult,
  CourierCancelResult,
} = require('../base/CourierAdapter');
const logger = require('../../config/logger');

class MockCourierAdapter extends CourierAdapter {
  constructor(config) {
    super(config);
    this.name = 'mockcourier';
  }

  async authenticate() {
    logger.info('MockCourier: using static API key auth');
    return this.config.API_KEY;
  }

  async createOrder(normalizedOrder) {
    const validation = this.validateOrder(normalizedOrder);
    if (!validation.valid) {
      return new CourierOrderResult({
        success: false,
        error: { code: 'VALIDATION_FAILED', message: validation.errors.join(', ') },
      });
    }

    await this._delay(50);

    if (normalizedOrder.metadata?.simulateFailure) {
      return new CourierOrderResult({
        success: false,
        error: {
          code: 'MOCK_FAILURE',
          message: 'Simulated courier failure for testing',
        },
      });
    }

    const mockOrderId = `MCK-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;
    const mockAwb = `MAWB${Math.floor(Math.random() * 9000000000) + 1000000000}`;

    const mockResponse = {
      order_id: mockOrderId,
      awb_number: mockAwb,
      status: 'ORDER_CREATED',
      estimated_delivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      message: 'Order created successfully',
    };

    logger.info('MockCourier: order created', { orderId: mockOrderId, awb: mockAwb });

    return new CourierOrderResult({
      success: true,
      courierOrderId: mockOrderId,
      awbNumber: mockAwb,
      rawResponse: mockResponse,
      normalizedStatus: 'CREATED',
    });
  }

  async trackShipment(courierOrderId, awbNumber) {
    await this._delay(30);

    const statuses = ['CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

    const mockEvents = [
      {
        status: randomStatus,
        courierStatus: randomStatus,
        location: 'Mumbai, MH',
        description: `Package is ${randomStatus.toLowerCase().replace(/_/g, ' ')}`,
        timestamp: new Date().toISOString(),
      },
      {
        status: 'CREATED',
        courierStatus: 'ORDER_CREATED',
        location: 'Delhi, DL',
        description: 'Order picked up from sender',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      },
    ];

    return new CourierTrackResult({
      success: true,
      status: randomStatus,
      courierStatus: randomStatus,
      location: 'Mumbai, MH',
      description: `Shipment ${awbNumber || courierOrderId} is ${randomStatus}`,
      courierTimestamp: new Date().toISOString(),
      events: mockEvents,
      rawResponse: { events: mockEvents, awb: awbNumber },
    });
  }

  async cancelOrder(courierOrderId, reason) {
    await this._delay(30);

    logger.info('MockCourier: order cancelled', { courierOrderId, reason });

    return new CourierCancelResult({
      success: true,
      message: `Order ${courierOrderId} cancelled successfully`,
      rawResponse: { cancelled: true, reason },
    });
  }

  validateOrder(order) {
    const errors = [];
    if (!order.sender?.name) errors.push('sender.name is required');
    if (!order.receiver?.name) errors.push('receiver.name is required');
    if (!order.receiver?.address?.pincode) errors.push('receiver.address.pincode is required');
    return { valid: errors.length === 0, errors };
  }

  mapStatus(courierStatus) {
    const STATUS_MAP = {
      ORDER_CREATED: 'CREATED',
      PICKED_UP: 'PICKED_UP',
      IN_TRANSIT: 'IN_TRANSIT',
      OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
      DELIVERED: 'DELIVERED',
      CANCELLED: 'CANCELLED',
      FAILED: 'FAILED',
    };
    return STATUS_MAP[courierStatus?.toUpperCase()] || 'IN_TRANSIT';
  }

  _delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

module.exports = MockCourierAdapter;
