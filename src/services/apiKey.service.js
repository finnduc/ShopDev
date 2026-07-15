const apiKeyModel = require('../models/apiKey.model');
const { getCache, setCache } = require('../helpers/cache');

const CACHE_TTL = 300; // api keys change very rarely - safe to cache for a few minutes

const findUser = async (key) => {
    const cacheKey = `apiKey:${key}`;

    const cached = await getCache(cacheKey);
    if (cached) return cached;

    const objKey = await apiKeyModel.findOne({ key, status: true }).lean();
    if (objKey) {
        await setCache(cacheKey, objKey, CACHE_TTL);
    }
    return objKey;
};

module.exports = findUser;
