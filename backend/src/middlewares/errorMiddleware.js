const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');
const env = require('../config/env');
const { AppError } = require('../utils/errors');

const errorMiddleware = (err, req, res, _next) => {
  const requestId = req.requestId || uuidv4();

  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    const details = err.errors?.map((e) => ({ field: e.path, message: e.message }));
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Database validation failed',
        details,
      },
      request_id: requestId,
    });
  }

  if (err.name === 'ValidationError' && err.details) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: err.message,
        details: err.details,
      },
      request_id: requestId,
    });
  }

  if (err instanceof AppError && err.isOperational) {
    logger.warn('Operational error', {
      requestId,
      code: err.code,
      message: err.message,
      path: req.path,
      method: req.method,
    });

    return res.status(err.httpStatus).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && { details: err.details }),
      },
      request_id: requestId,
    });
  }

  logger.error('Unhandled error', {
    requestId,
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  const message = env.IS_PRODUCTION
    ? 'An unexpected error occurred. Please try again.'
    : err.message;

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message,
      ...(env.IS_DEVELOPMENT && { stack: err.stack }),
    },
    request_id: requestId,
  });
};

module.exports = errorMiddleware;
