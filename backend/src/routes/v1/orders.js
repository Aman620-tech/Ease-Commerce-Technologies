const express = require('express');
const router = express.Router();

const orderController = require('../../controllers/orderController');
const { authenticate } = require('../../middlewares/authMiddleware');
const validate = require('../../middlewares/validationMiddleware');
const { bulkOrderLimiter } = require('../../middlewares/rateLimitMiddleware');
const {
  createOrderRules,
  createBulkOrderRules,
  cancelOrderRules,
  listOrdersRules,
} = require('../../validators/order.validator');
const { param } = require('express-validator');

// All order routes require authentication
router.use(authenticate);

/**
 * @swagger
 * /api/v1/orders:
 *   post:
 *     summary: Create a single order/shipment
 *     tags: [Orders]
 */
router.post('/', createOrderRules, validate, orderController.createOrder.bind(orderController));

/**
 * @swagger
 * /api/v1/orders:
 *   get:
 *     summary: List all orders with filters, pagination, sorting
 *     tags: [Orders]
 */
router.get('/', listOrdersRules, validate, orderController.listOrders.bind(orderController));

/**
 * @swagger
 * /api/v1/orders/bulk:
 *   post:
 *     summary: Submit up to 100 orders asynchronously
 *     tags: [Orders]
 */
router.post(
  '/bulk',
  bulkOrderLimiter,
  createBulkOrderRules,
  validate,
  orderController.createBulkOrders.bind(orderController),
);

router.get(
  '/batches/:batch_id',
  [param('batch_id').notEmpty()],
  validate,
  orderController.getBatchStatus.bind(orderController),
);


router.get(
  '/:order_id',
  [param('order_id').isUUID().withMessage('order_id must be a valid UUID')],
  validate,
  orderController.getOrder.bind(orderController),
);


router.get(
  '/:order_id/track',
  [param('order_id').isUUID()],
  validate,
  orderController.trackOrder.bind(orderController),
);


router.post(
  '/:order_id/cancel',
  cancelOrderRules,
  validate,
  orderController.cancelOrder.bind(orderController),
);

module.exports = router;
