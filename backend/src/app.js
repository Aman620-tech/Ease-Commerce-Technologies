const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const xssClean = require('xss-clean');
const hpp = require('hpp');
const swaggerUi = require('swagger-ui-express');

const env = require('./config/env');
const swaggerSpec = require('./docs/swagger');
const { requestId, httpLogger } = require('./middlewares/loggerMiddleware');
const { standardLimiter } = require('./middlewares/rateLimitMiddleware');
const errorMiddleware = require('./middlewares/errorMiddleware');
const { NotFoundError } = require('./utils/errors');

const app = express();

app.use(helmet({
  contentSecurityPolicy: env.IS_PRODUCTION,
  crossOriginEmbedderPolicy: env.IS_PRODUCTION,
}));

app.use(cors({
  origin: env.CORS_ORIGIN,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(xssClean());   
app.use(hpp());        
app.use(compression());

app.use(requestId);
app.use(httpLogger);

app.use(`/api/${env.API_VERSION}`, standardLimiter);

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: env.NODE_ENV,
  });
});

if (!env.IS_PRODUCTION) {
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      explorer: true,
      customSiteTitle: 'Courier Platform API Docs',
    }),
  );
}

app.use(`/api/${env.API_VERSION}`, require('./routes/v1/index'));

app.use((req, _res, next) => {
  next(new NotFoundError('Route', req.originalUrl));
});

app.use(errorMiddleware);

module.exports = app;
