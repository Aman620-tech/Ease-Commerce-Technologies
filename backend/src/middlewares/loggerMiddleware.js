const morgan = require('morgan');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');
const env = require('../config/env');

const requestId = (req, res, next) => {
  req.requestId = req.headers['x-request-id'] || uuidv4();
  res.setHeader('X-Request-Id', req.requestId);
  next();
};

const httpLogger = morgan(
  env.IS_PRODUCTION ? 'combined' : 'dev',
  {
    stream: {
      write: (message) => logger.http(message.trim()),
    },
    skip: (req) => req.url === '/health',
  },
);

module.exports = { requestId, httpLogger };
