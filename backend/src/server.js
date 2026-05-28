const app = require('./app');
const env = require('./config/env');
const logger = require('./config/logger');
const { testConnection } = require('./models');
const { startBulkOrderWorker, stopBulkOrderWorker } = require('./workers/bulkOrderWorker');
const { closeQueue } = require('./queues/bulkOrderQueue');
const { closeRedis } = require('./config/redis');

let server;

async function startServer() {
  try {
    await testConnection();

    startBulkOrderWorker();

    server = app.listen(env.PORT, () => {
      logger.info(`🚀 Server started`, {
        port: env.PORT,
        environment: env.NODE_ENV,
        apiDocs: env.IS_DEVELOPMENT ? `http://localhost:${env.PORT}/api-docs` : 'disabled',
      });
    });

    server.on('error', (err) => {
      logger.error('HTTP server error', { error: err.message });
      process.exit(1);
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err.message, stack: err.stack });
    process.exit(1);
  }
}

async function shutdown(signal) {
  logger.info(`${signal} received. Starting graceful shutdown...`);

  server?.close(async () => {
    logger.info('HTTP server closed');

    try {
      await stopBulkOrderWorker();
      await closeQueue();
      await closeRedis();
      logger.info('Graceful shutdown complete');
      process.exit(0);
    } catch (err) {
      logger.error('Error during shutdown', { error: err.message });
      process.exit(1);
    }
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Promise Rejection', { reason, promise });
  if (env.IS_DEVELOPMENT) process.exit(1);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception', { error: err.message, stack: err.stack });
  process.exit(1);
});

startServer();
