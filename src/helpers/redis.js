const Redis = require('ioredis');
const logger = require('./logger');

const redisClient = new Redis(process.env.REDIS_URI || 'redis://localhost:6379', {
    maxRetriesPerRequest: 2,
    retryStrategy: (times) => Math.min(times * 200, 2000)
});

redisClient.on('connect', () => logger.info('Connected Redis success'));
redisClient.on('error', (err) => logger.error(`Redis error: ${err.message}`));

module.exports = redisClient;
