const keyTokenModel = require("../models/keyToken.model");
const { getCache, setCache, delCache } = require("../helpers/cache");

const CACHE_TTL = 120; // short TTL since a fresh login rotates the keypair

class keyTokenService {
    static createKeyToken = async ({ user , refreshToken , publicKey , privateKey }) => {
        try {
            const filter = { user: user }, update = { publicKey, privateKey , refreshTokensUsed: [] , refreshToken }, options = { upsert: true, new: true};
            const tokens = await keyTokenModel.findOneAndUpdate(
                filter,
                update,
                options
            );

            await delCache(`keyToken:${user}`);

            return tokens ? tokens.publicKey : null;
        } catch (error) {
            return error;
        }
    }

    static findByUserName = async (userName) => {
        const cacheKey = `keyToken:${userName}`;

        const cached = await getCache(cacheKey);
        if (cached) return cached;

        const keyStore = await keyTokenModel.findOne({ user: userName }).lean();
        if (keyStore) {
            await setCache(cacheKey, keyStore, CACHE_TTL);
        }
        return keyStore;
    }

    static removeKeyByUserName = async (userName) => {
        const result = await keyTokenModel.deleteMany( { user: userName });
        await delCache(`keyToken:${userName}`);
        return result;
    }

    // called on every /refresh: rotates the refresh token and remembers the old one
    // so it can be recognized as "already used" if it's ever presented again
    static rotateRefreshToken = async ({ userName, oldRefreshToken, newRefreshToken }) => {
        const updated = await keyTokenModel.findOneAndUpdate(
            { user: userName },
            {
                refreshToken: newRefreshToken,
                $addToSet: { refreshTokensUsed: oldRefreshToken }
            },
            { new: true }
        );
        await delCache(`keyToken:${userName}`);
        return updated;
    }
};

module.exports = keyTokenService;
