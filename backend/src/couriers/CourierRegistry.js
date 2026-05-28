const env = require('../config/env');
const logger = require('../config/logger');


const UrbaneBoltAdapter = require('./urbanebolt/UrbaneBoltAdapter');
const MockCourierAdapter = require('./mockcourier/MockCourierAdapter');


class CourierRegistry {
  constructor() {
    this._adapters = new Map();
  }

  register(name, adapter) {
    const key = name.toLowerCase().trim();
    this._adapters.set(key, adapter);
    logger.info(`Courier registered: ${key}`);
  }


  get(courierPartner) {
    const key = courierPartner?.toLowerCase?.().trim();
    const adapter = this._adapters.get(key);

    if (!adapter) {
      const { AppError } = require('../utils/errors');
      throw new AppError(
        `Unknown courier_partner: "${courierPartner}". Supported couriers: ${this.getSupportedCouriers().join(', ')}`,
        400,
        'UNKNOWN_COURIER',
      );
    }

    return adapter;
  }

  has(courierPartner) {
    return this._adapters.has(courierPartner?.toLowerCase?.().trim());
  }

  getSupportedCouriers() {
    return Array.from(this._adapters.keys());
  }
}

const registry = new CourierRegistry();

registry.register('urbanebolt', new UrbaneBoltAdapter(env.COURIERS.urbanebolt));
registry.register('mockcourier', new MockCourierAdapter(env.COURIERS.mockcourier));

module.exports = registry;
