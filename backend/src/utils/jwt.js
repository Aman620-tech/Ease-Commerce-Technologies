const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { UnauthorizedError } = require('./errors');


const signAccessToken = (payload) => {
  return jwt.sign(payload, env.JWT.SECRET, {
    expiresIn: env.JWT.EXPIRES_IN,
    issuer: 'courier-platform',
    audience: 'courier-platform-api',
  });
};

const signRefreshToken = (payload) => {
  return jwt.sign(payload, env.JWT.REFRESH_SECRET, {
    expiresIn: env.JWT.REFRESH_EXPIRES_IN,
    issuer: 'courier-platform',
    audience: 'courier-platform-refresh',
  });
};

const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, env.JWT.SECRET, {
      issuer: 'courier-platform',
      audience: 'courier-platform-api',
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new UnauthorizedError('Access token expired');
    }
    throw new UnauthorizedError('Invalid access token');
  }
};


const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, env.JWT.REFRESH_SECRET, {
      issuer: 'courier-platform',
      audience: 'courier-platform-refresh',
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new UnauthorizedError('Refresh token expired. Please login again');
    }
    throw new UnauthorizedError('Invalid refresh token');
  }
};

const generateTokenPair = (user) => {
  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };

  return {
    access_token: signAccessToken(payload),
    refresh_token: signRefreshToken({ sub: user.id }),
    token_type: 'Bearer',
    expires_in: env.JWT.EXPIRES_IN,
  };
};

module.exports = { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken, generateTokenPair };
