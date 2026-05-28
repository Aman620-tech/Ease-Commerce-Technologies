class CourierAdapter {
  constructor(config) {
    if (new.target === CourierAdapter) {
      throw new TypeError('CourierAdapter is abstract and cannot be instantiated directly');
    }
    this.config = config;
    this.name = 'base'; 
  }

  async authenticate() {
    throw new Error(`${this.constructor.name}.authenticate() is not implemented`);
  }

  async createOrder(normalizedOrder) {
    throw new Error(`${this.constructor.name}.createOrder() is not implemented`);
  }

  async trackShipment(courierOrderId, awbNumber) {
    throw new Error(`${this.constructor.name}.trackShipment() is not implemented`);
  }


  async cancelOrder(courierOrderId, reason) {
    throw new Error(`${this.constructor.name}.cancelOrder() is not implemented`);
  }

  validateOrder(normalizedOrder) {
    throw new Error(`${this.constructor.name}.validateOrder() is not implemented`);
  }


  mapStatus(courierStatus) {
    throw new Error(`${this.constructor.name}.mapStatus() is not implemented`);
  }
}

class CourierOrderResult {
  constructor({ success, courierOrderId, awbNumber, rawResponse, normalizedStatus, error }) {
    this.success = success;
    this.courierOrderId = courierOrderId || null;
    this.awbNumber = awbNumber || null;
    this.rawResponse = rawResponse || null;
    this.normalizedStatus = normalizedStatus || 'PENDING';
    this.error = error || null;
  }
}

class CourierTrackResult {
  constructor({ success, status, courierStatus, location, description, courierTimestamp, events, rawResponse, error }) {
    this.success = success;
    this.status = status;
    this.courierStatus = courierStatus || null;
    this.location = location || null;
    this.description = description || null;
    this.courierTimestamp = courierTimestamp || null;
    this.events = events || [];      
    this.rawResponse = rawResponse || null;
    this.error = error || null;
  }
}

class CourierCancelResult {
  constructor({ success, message, rawResponse, error }) {
    this.success = success;
    this.message = message || null;
    this.rawResponse = rawResponse || null;
    this.error = error || null;
  }
}

module.exports = { CourierAdapter, CourierOrderResult, CourierTrackResult, CourierCancelResult };
