const express = require('express');
const router = express.Router();
const CourierRegistry = require('../../couriers/CourierRegistry');

router.use('/auth', require('./auth'));
router.use('/orders', require('./orders'));

router.get('/couriers', (_req, res) => {
  res.json({
    success: true,
    data: {
      supported_couriers: CourierRegistry.getSupportedCouriers(),
    },
  });
});

module.exports = router;
