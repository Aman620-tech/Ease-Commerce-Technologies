const { body, param, query } = require('express-validator');
const CourierRegistry = require('../couriers/CourierRegistry');

const addressValidator = (prefix) => [
  body(`${prefix}.line1`).notEmpty().withMessage(`${prefix}.line1 is required`).trim(),
  body(`${prefix}.line2`).optional().trim(),
  body(`${prefix}.city`).notEmpty().withMessage(`${prefix}.city is required`).trim(),
  body(`${prefix}.state`).notEmpty().withMessage(`${prefix}.state is required`).trim(),
  body(`${prefix}.pincode`)
    .notEmpty()
    .withMessage(`${prefix}.pincode is required`)
    .isPostalCode('IN')
    .withMessage(`${prefix}.pincode must be a valid Indian postal code`),
  body(`${prefix}.country`).optional().isLength({ max: 2 }),
];

const contactValidator = (prefix) => [
  body(`${prefix}.name`)
    .notEmpty()
    .withMessage(`${prefix}.name is required`)
    .isLength({ min: 2, max: 100 })
    .trim(),
  body(`${prefix}.phone`)
    .notEmpty()
    .withMessage(`${prefix}.phone is required`)
    .matches(/^[6-9]\d{9}$/)
    .withMessage(`${prefix}.phone must be a valid 10-digit Indian mobile number`),
  body(`${prefix}.email`)
    .optional()
    .isEmail()
    .withMessage(`${prefix}.email must be a valid email address`)
    .normalizeEmail(),
];

const coreOrderRules = [
  body('internal_order_id')
    .notEmpty()
    .withMessage('internal_order_id is required')
    .isLength({ max: 100 })
    .trim(),

  body('courier_partner')
    .notEmpty()
    .withMessage('courier_partner is required')
    .custom((value) => {
      if (!CourierRegistry.has(value)) {
        throw new Error(
          `Unknown courier_partner: "${value}". Supported: ${CourierRegistry.getSupportedCouriers().join(', ')}`,
        );
      }
      return true;
    }),

  // Sender
  ...contactValidator('sender'),
  ...addressValidator('sender.address'),

  // Receiver
  ...contactValidator('receiver'),
  ...addressValidator('receiver.address'),

  // Package
  body('package.weight')
    .notEmpty()
    .withMessage('package.weight is required')
    .isFloat({ min: 0.01 })
    .withMessage('package.weight must be a positive number'),
  body('package.dimensions.length').optional().isFloat({ min: 0 }),
  body('package.dimensions.breadth').optional().isFloat({ min: 0 }),
  body('package.dimensions.height').optional().isFloat({ min: 0 }),
  body('package.declared_value').optional().isFloat({ min: 0 }),
  body('package.items_count').optional().isInt({ min: 1 }),
  body('package.description').optional().isLength({ max: 500 }).trim(),

  // Payment
  body('payment_mode')
    .optional()
    .isIn(['PREPAID', 'COD'])
    .withMessage('payment_mode must be PREPAID or COD'),
  body('cod_amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('cod_amount must be a non-negative number'),
];

const createOrderRules = [...coreOrderRules];

const createBulkOrderRules = [
  body('orders')
    .isArray({ min: 1, max: 100 })
    .withMessage('orders must be an array with 1-100 items'),
  body('orders.*.internal_order_id')
    .notEmpty()
    .withMessage('orders[*].internal_order_id is required'),
  body('orders.*.courier_partner')
    .notEmpty()
    .withMessage('orders[*].courier_partner is required')
    .custom((value) => {
      if (!CourierRegistry.has(value)) {
        throw new Error(`Unknown courier_partner: "${value}"`);
      }
      return true;
    }),
  body('orders.*.sender.name').notEmpty().withMessage('orders[*].sender.name is required'),
  body('orders.*.sender.phone')
    .notEmpty()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('orders[*].sender.phone must be a valid mobile number'),
  body('orders.*.receiver.name').notEmpty().withMessage('orders[*].receiver.name is required'),
  body('orders.*.receiver.phone')
    .notEmpty()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('orders[*].receiver.phone must be a valid mobile number'),
  body('orders.*.receiver.address.pincode')
    .notEmpty()
    .withMessage('orders[*].receiver.address.pincode is required'),
  body('orders.*.package.weight')
    .notEmpty()
    .isFloat({ min: 0.01 })
    .withMessage('orders[*].package.weight must be > 0'),
];

const cancelOrderRules = [
  param('order_id').isUUID().withMessage('order_id must be a valid UUID'),
  body('reason').optional().isLength({ max: 500 }).trim(),
];

const listOrdersRules = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('status').optional().isIn([
    'PENDING', 'CREATED', 'PICKED_UP', 'IN_TRANSIT',
    'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'FAILED',
    'RETURN_IN_TRANSIT', 'RETURNED',
  ]),
  query('courier_partner').optional().trim(),
  query('sort_by').optional().isIn(['created_at', 'updated_at', 'status']),
  query('sort_dir').optional().isIn(['ASC', 'DESC']),
  query('from_date').optional().isISO8601().toDate(),
  query('to_date').optional().isISO8601().toDate(),
];

module.exports = {
  createOrderRules,
  createBulkOrderRules,
  cancelOrderRules,
  listOrdersRules,
};
