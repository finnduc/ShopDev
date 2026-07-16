require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./src/app');
const logger = require('./src/helpers/logger');
const redisClient = require('./src/helpers/redis');

const PORT = process.env.PORT || 3000;

const server = app.listen( PORT , () => {
    logger.info(`Server listening on http://localhost:${PORT}`);
});

const closeConnections = async () => {
    try {
        await mongoose.connection.close();
        logger.info('MongoDB connection closed');
    } catch (err) {
        logger.error(`Error closing MongoDB connection: ${err.message}`);
    }
    try {
        await redisClient.quit();
        logger.info('Redis connection closed');
    } catch (err) {
        logger.error(`Error closing Redis connection: ${err.message}`);
    }
};

const shutdown = (signal) => {
    logger.info(`${signal} received: shutting down gracefully...`);

    server.close(async () => {
        logger.info('HTTP server closed');
        await closeConnections();
        process.exit(0);
    });

    // Force exit if shutdown hangs (e.g. connections not draining)
    setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
    }, 10000).unref();
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// The process is in an undefined state after either of these - log with full
// detail and exit non-zero rather than keep serving requests. A process
// manager (Docker restart policy, PM2, systemd, ...) is expected to restart us.
const fatalError = (kind) => (err) => {
    logger.error(`${kind}: ${err instanceof Error ? err.message : String(err)}`, {
        stack: err instanceof Error ? err.stack : undefined
    });

    server.close(async () => {
        await closeConnections();
        process.exit(1);
    });

    setTimeout(() => process.exit(1), 10000).unref();
};

process.on('uncaughtException', fatalError('Uncaught Exception'));
process.on('unhandledRejection', fatalError('Unhandled Rejection'));
