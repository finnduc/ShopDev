const redisClient = require('./redis');
const logger = require('./logger');

// Every function here fails open: if Redis is unavailable or errors,
// we log and fall through as a cache miss rather than break the request.

const getCache = async (key) => {
    try {
        const value = await redisClient.get(key);
        return value ? JSON.parse(value) : null;
    } catch (err) {
        logger.error(`Cache get failed for "${key}": ${err.message}`);
        return null;
    }
};

const setCache = async (key, value, ttlSeconds = 60) => {
    try {
        await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (err) {
        logger.error(`Cache set failed for "${key}": ${err.message}`);
    }
};

const delCache = async (key) => {
    try {
        await redisClient.del(key);
    } catch (err) {
        logger.error(`Cache del failed for "${key}": ${err.message}`);
    }
};

// Cache-busting for list/search endpoints: rather than tracking every
// individual cached page/sort/filter combination, each write bumps a
// version counter and every cache key for that namespace embeds the
// current version - old entries are simply never read again and expire
// naturally via their TTL.
const getCacheVersion = async (namespace) => {
    try {
        const v = await redisClient.get(`version:${namespace}`);
        return v || '0';
    } catch (err) {
        logger.error(`Cache version read failed for "${namespace}": ${err.message}`);
        return '0';
    }
};

const bumpCacheVersion = async (namespace) => {
    try {
        await redisClient.incr(`version:${namespace}`);
    } catch (err) {
        logger.error(`Cache version bump failed for "${namespace}": ${err.message}`);
    }
};

module.exports = {
    getCache,
    setCache,
    delCache,
    getCacheVersion,
    bumpCacheVersion
};
