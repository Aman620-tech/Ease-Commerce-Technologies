const express = require('express');
const router = express.Router();

const { authController, loginRules, refreshRules } = require('../../controllers/authController');
const { authenticate } = require('../../middlewares/authMiddleware');
const validate = require('../../middlewares/validationMiddleware');
const { authLimiter } = require('../../middlewares/rateLimitMiddleware');

router.post('/login', authLimiter, loginRules, validate, authController.login.bind(authController));
router.post('/refresh', refreshRules, validate, authController.refresh.bind(authController));
router.post('/logout', authenticate, authController.logout.bind(authController));
router.get('/me', authenticate, authController.me.bind(authController));

module.exports = router;
