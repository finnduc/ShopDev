require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./src/app');
const logger = require('./src/helpers/logger');
const redisClient = require('./src/helpers/redis');

const PORT = process.env.PORT || 3000;

const server = app.listen( PORT , () => {
    logger.info(`Server listening on http://localhost:${PORT}`);
});

const shutdown = (signal) => {
    logger.info(`${signal} received: shutting down gracefully...`);

    server.close(async () => {
        logger.info('HTTP server closed');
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
