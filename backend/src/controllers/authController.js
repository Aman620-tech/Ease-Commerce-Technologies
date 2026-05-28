const authService = require('../services/authService');
const { sendSuccess, sendCreated } = require('../utils/response');
const { body } = require('express-validator');

class AuthController {
  // POST /api/v1/auth/login
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const { user, tokens } = await authService.login(email, password);

      return sendSuccess(res, { user, ...tokens }, 200, 'Login successful');
    } catch (err) {
      next(err);
    }
  }

  // POST /api/v1/auth/refresh
  async refresh(req, res, next) {
    try {
      const { refresh_token } = req.body;
      const { tokens } = await authService.refreshToken(refresh_token);
      return sendSuccess(res, tokens, 200, 'Token refreshed');
    } catch (err) {
      next(err);
    }
  }

  // POST /api/v1/auth/logout
  async logout(req, res, next) {
    try {
      await authService.logout(req.user.id);
      return sendSuccess(res, null, 200, 'Logged out successfully');
    } catch (err) {
      next(err);
    }
  }

  // GET /api/v1/auth/me
  async me(req, res, next) {
    try {
      const user = await authService.getProfile(req.user.id);
      return sendSuccess(res, user);
    } catch (err) {
      next(err);
    }
  }
}

// Validation rules defined alongside controller for locality
const loginRules = [
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password required'),
];

const refreshRules = [
  body('refresh_token').notEmpty().withMessage('refresh_token required'),
];

module.exports = { authController: new AuthController(), loginRules, refreshRules };
