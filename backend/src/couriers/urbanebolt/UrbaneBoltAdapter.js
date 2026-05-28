const axios = require('axios');
const axiosRetry = require('axios-retry').default;
const { CourierAdapter, CourierOrderResult, CourierTrackResult, CourierCancelResult } = require('../base/CourierAdapter');
const { getRedisClient } = require('../../config/redis');
const logger = require('../../config/logger');
const { AppError } = require('../../utils/errors');

const TOKEN_CACHE_KEY = 'courier:urbanebolt:auth_token';
const TOKEN_TTL_BUFFER_SECONDS = 60;


class UrbaneBoltAdapter extends CourierAdapter {
  constructor(config) {
    super(config);
    this.name = 'urbanebolt';

    // Build an axios instance scoped to UrbaneBolt
    this.httpClient = axios.create({
      baseURL: config.BASE_URL,
      timeout: config.TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });

    // Attach automatic retry with exponential backoff for 5xx and network errors
    axiosRetry(this.httpClient, {
      retries: config.RETRY_COUNT,
      retryDelay: (retryCount) => retryCount * config.RETRY_DELAY,
      retryCondition: (error) => {
        return (
          axiosRetry.isNetworkOrIdempotentRequestError(error) ||
          (error.response && error.response.status >= 500)
        );
      },
      onRetry: (retryCount, error, requestConfig) => {
        logger.warn(`UrbaneBolt API retry ${retryCount}`, {
          url: requestConfig.url,
          error: error.message,
        });
      },
    });

    // Intercept every response to inject fresh auth token
    this.httpClient.interceptors.request.use(async (config) => {
      if (!config.url.includes('/auth') && !config.skipAuth) {
        const token = await this.getToken();
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
  }

  // ── Authentication ───────────────────────────────────────────────────────────

  async getToken() {
    const redis = getRedisClient();
    const cached = await redis.get(TOKEN_CACHE_KEY);
    if (cached) return cached;

    return this.authenticate();
  }

  async authenticate() {
    try {
      const response = await this.httpClient.post(
        '/auth/token',
        {
          client_id: this.config.CLIENT_ID,
          client_secret: this.config.CLIENT_SECRET,
          grant_type: 'client_credentials',
        },
        { skipAuth: true }, // Prevent infinite loop in request interceptor
      );

      const { access_token, expires_in } = response.data;

      if (!access_token) {
        throw new Error('No access_token in auth response');
      }

      const ttl = (expires_in || 3600) - TOKEN_CACHE_KEY_BUFFER_SECONDS;
      const redis = getRedisClient();
      await redis.setex(TOKEN_CACHE_KEY, Math.max(ttl, 60), access_token);

      logger.info('UrbaneBolt: authentication successful');
      return access_token;
    } catch (err) {
      logger.error('UrbaneBolt: authentication failed', { error: err.message });
      throw new AppError('Courier authentication failed', 503, 'COURIER_AUTH_FAILED');
    }
  }

  // ── Create Order ─────────────────────────────────────────────────────────────

  async createOrder(normalizedOrder) {
    const validation = this.validateOrder(normalizedOrder);
    if (!validation.valid) {
      return new CourierOrderResult({
        success: false,
        error: { code: 'VALIDATION_FAILED', message: validation.errors.join(', ') },
      });
    }

    const payload = this._mapToUrbaneBoltPayload(normalizedOrder);

    try {
      const response = await this.httpClient.post('/api/v1/orders', payload);
      const data = response.data;

      return new CourierOrderResult({
        success: true,
        courierOrderId: data.order_id || data.shipment_id,
        awbNumber: data.awb || data.awb_number || data.tracking_number,
        rawResponse: data,
        normalizedStatus: 'CREATED',
      });
    } catch (err) {
      return this._handleHttpError(err, CourierOrderResult);
    }
  }

  // ── Track Shipment ───────────────────────────────────────────────────────────

  async trackShipment(courierOrderId, awbNumber) {
    try {
      // Try AWB first, fall back to order ID
      const trackingId = awbNumber || courierOrderId;
      const response = await this.httpClient.get(`/api/v1/shipments/${trackingId}/track`);
      const data = response.data;

      const latestEvent = data.events?.[0] || {};

      return new CourierTrackResult({
        success: true,
        status: this.mapStatus(latestEvent.status || data.status),
        courierStatus: latestEvent.status || data.status,
        location: latestEvent.location || data.current_location,
        description: latestEvent.description || data.status_description,
        courierTimestamp: latestEvent.timestamp || data.updated_at,
        events: (data.events || []).map((e) => ({
          status: this.mapStatus(e.status),
          courierStatus: e.status,
          location: e.location,
          description: e.description,
          timestamp: e.timestamp,
        })),
        rawResponse: data,
      });
    } catch (err) {
      return this._handleHttpError(err, CourierTrackResult);
    }
  }

  // ── Cancel Order ─────────────────────────────────────────────────────────────

  async cancelOrder(courierOrderId, reason = 'Customer request') {
    try {
      const response = await this.httpClient.post(`/api/v1/orders/${courierOrderId}/cancel`, {
        reason,
      });

      return new CourierCancelResult({
        success: true,
        message: response.data.message || 'Order cancelled successfully',
        rawResponse: response.data,
      });
    } catch (err) {
      return this._handleHttpError(err, CourierCancelResult);
    }
  }

  // ── Validation ───────────────────────────────────────────────────────────────

  validateOrder(order) {
    const errors = [];
    if (!order.sender?.name) errors.push('sender.name is required');
    if (!order.sender?.phone) errors.push('sender.phone is required');
    if (!order.sender?.address?.line1) errors.push('sender.address.line1 is required');
    if (!order.sender?.address?.city) errors.push('sender.address.city is required');
    if (!order.sender?.address?.pincode) errors.push('sender.address.pincode is required');
    if (!order.receiver?.name) errors.push('receiver.name is required');
    if (!order.receiver?.phone) errors.push('receiver.phone is required');
    if (!order.receiver?.address?.pincode) errors.push('receiver.address.pincode is required');
    if (!order.package?.weight) errors.push('package.weight is required');
    return { valid: errors.length === 0, errors };
  }

  // ── Status Mapping ───────────────────────────────────────────────────────────

  mapStatus(courierStatus) {
    const STATUS_MAP = {
      // UrbaneBolt → Our normalized status
      ORDER_CREATED: 'CREATED',
      MANIFESTED: 'CREATED',
      PICKED_UP: 'PICKED_UP',
      IN_TRANSIT: 'IN_TRANSIT',
      OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
      DELIVERED: 'DELIVERED',
      CANCELLED: 'CANCELLED',
      FAILED_DELIVERY: 'FAILED',
      RTO_INITIATED: 'RETURN_IN_TRANSIT',
      RTO_DELIVERED: 'RETURNED',
      LOST: 'FAILED',
    };

    return STATUS_MAP[courierStatus?.toUpperCase()] || 'IN_TRANSIT';
  }

  // ── Private Helpers ──────────────────────────────────────────────────────────

  _mapToUrbaneBoltPayload(order) {
    return {
      reference_number: order.internalOrderId,
      pickup: {
        name: order.sender.name,
        phone: order.sender.phone,
        email: order.sender.email,
        address: {
          line1: order.sender.address.line1,
          line2: order.sender.address.line2,
          city: order.sender.address.city,
          state: order.sender.address.state,
          pincode: order.sender.address.pincode,
          country: order.sender.address.country || 'IN',
        },
      },
      delivery: {
        name: order.receiver.name,
        phone: order.receiver.phone,
        email: order.receiver.email,
        address: {
          line1: order.receiver.address.line1,
          line2: order.receiver.address.line2,
          city: order.receiver.address.city,
          state: order.receiver.address.state,
          pincode: order.receiver.address.pincode,
          country: order.receiver.address.country || 'IN',
        },
      },
      package: {
        weight: order.package.weight,
        length: order.package.dimensions?.length,
        breadth: order.package.dimensions?.breadth,
        height: order.package.dimensions?.height,
        declared_value: order.package.declaredValue,
        items_count: order.package.itemsCount || 1,
        description: order.package.description,
      },
      payment_mode: order.paymentMode || 'PREPAID',
      cod_amount: order.codAmount || 0,
    };
  }

  _handleHttpError(err, ResultClass) {
    if (err.response) {
      const { status, data } = err.response;

      // 401 — token may have expired; caller will handle re-auth
      if (status === 401) {
        const redis = getRedisClient();
        redis.del(TOKEN_CACHE_KEY).catch(() => {});
      }

      logger.error('UrbaneBolt API error', {
        status,
        data,
        url: err.config?.url,
      });

      return new ResultClass({
        success: false,
        rawResponse: data,
        error: {
          code: `COURIER_${status}`,
          message: data?.message || data?.error || 'Courier API error',
          courierCode: data?.error_code,
        },
      });
    }

    // Network / timeout error
    logger.error('UrbaneBolt network error', { error: err.message });
    return new ResultClass({
      success: false,
      error: {
        code: 'COURIER_NETWORK_ERROR',
        message: 'Unable to reach courier API',
        details: err.message,
      },
    });
  }
}

// Fix: use correct constant name
const TOKEN_CACHE_KEY_BUFFER_SECONDS = TOKEN_TTL_BUFFER_SECONDS;

module.exports = UrbaneBoltAdapter;
