const { User } = require('../models');
const { generateTokenPair, verifyRefreshToken } = require('../utils/jwt');
const { UnauthorizedError, NotFoundError } = require('../utils/errors');
const logger = require('../config/logger');

class AuthService {

  async login(email, password) {
    const user = await User.findOne({ where: { email: email.toLowerCase() } });

    if (!user || !user.is_active) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordValid = await user.validatePassword(password);
    if (!passwordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokens = generateTokenPair(user);

    await user.update({
      refresh_token: tokens.refresh_token,
      last_login_at: new Date(),
    });

    logger.info('User logged in', { userId: user.id, email: user.email });

    return { user: user.toSafeJSON(), tokens };
  }

  async refreshToken(refreshToken) {
    const decoded = verifyRefreshToken(refreshToken);

    const user = await User.findByPk(decoded.sub);
    if (!user || !user.is_active || user.refresh_token !== refreshToken) {
      throw new UnauthorizedError('Invalid or reused refresh token');
    }

    const tokens = generateTokenPair(user);
    await user.update({ refresh_token: tokens.refresh_token });

    return { tokens };
  }


  async logout(userId) {
    await User.update({ refresh_token: null }, { where: { id: userId } });
    logger.info('User logged out', { userId });
  }


  async getProfile(userId) {
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password', 'refresh_token'] },
    });
    if (!user) throw new NotFoundError('User', userId);
    return user;
  }
}

module.exports = new AuthService();
