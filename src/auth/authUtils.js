const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const  asyncHandler  = require('../helpers/asyncHandle');
const keyTokenService = require('../services/keyToken.service');
const accessService = require('../services/access.service');


const HEADERS = {
    API_KEY: 'x-api-key',
    CLIENT_ID: 'x-client-id',
    AUTHORIZATION: 'authorization',
};

const creatTokenPair = async ( payload , publicKey , privateKey) => {
    try {
        // jti guarantees a unique token even if issued within the same second as
        // another one for the same user (same payload + same iat would otherwise
        // sign to the exact same JWT string, which breaks refresh-token rotation)
        const accessToken = await jwt.sign(
            { ...payload, jti: crypto.randomUUID() },
            privateKey,
            {
                algorithm: 'RS256',
                expiresIn: '2 days'
            }
        );

        const refreshToken = await jwt.sign(
            { ...payload, jti: crypto.randomUUID() },
            privateKey,
            {
                algorithm: 'RS256',
                expiresIn: '7 days'
            }
        );

        return { accessToken, refreshToken };

    } catch (error) {
        return {
            status: 'ERR',
            message: error
        }
    }
};

const authentication = asyncHandler ( async (req, res, next) => {
    /*
    1 - check userName misssing ???
    2 - get accessToken ???
    3 - verifyToken ???
    4 - check user in dbs ???
    5 - check keyStore with this userName ???
    6 - OK all => return next()
     */
    try {
        const userName = req.headers[HEADERS.CLIENT_ID];
        if(!userName) {
            return res.status(401).json({
                message: 'The userName is required'
            });
        }

        const keyStore = await keyTokenService.findByUserName(userName);
        if(!keyStore) {
            return res.status(401).json({
                message: 'The userName does not exist'
            });
        }

        const accessToken = req.headers[HEADERS.AUTHORIZATION];
        if(!accessToken) {
            return res.status(401).json({
                message: 'The accessToken is required'
            });
        }

        const decodeUser = jwt.verify(accessToken, keyStore.publicKey);

        req.user = decodeUser.user;
        req.role = decodeUser.role;
        if(decodeUser.user !== userName ) {
            return res.status(401).json({
                message: 'The userName is not valid'
            });
        }

        req.keyStore = keyStore;

        return next();

    } catch (error) {
        return res.status(400).json({
            message: "Error. Please try again"
        });
    }
});

// exchanges a still-valid refresh token for a new access/refresh token pair,
// without requiring a (possibly expired) access token
const handlerRefreshToken = asyncHandler( async (req, res, next) => {
    const userName = req.headers[HEADERS.CLIENT_ID];
    if(!userName) {
        return res.status(401).json({
            message: 'The userName is required'
        });
    }

    const refreshToken = req.headers[HEADERS.AUTHORIZATION];
    if(!refreshToken) {
        return res.status(401).json({
            message: 'The refreshToken is required'
        });
    }

    const keyStore = await keyTokenService.findByUserName(userName);
    if(!keyStore) {
        return res.status(401).json({
            message: 'The userName does not exist'
        });
    }

    if(keyStore.refreshTokensUsed.includes(refreshToken)) {
        // this refresh token was already rotated out once before - it being presented
        // again means it (or a stolen copy of it) is being reused, so kill the whole session
        await keyTokenService.removeKeyByUserName(userName);
        return res.status(403).json({
            message: 'Something went wrong, please login again'
        });
    }

    if(keyStore.refreshToken !== refreshToken) {
        return res.status(401).json({
            message: 'Invalid refresh token'
        });
    }

    let decoded;
    try {
        decoded = jwt.verify(refreshToken, keyStore.publicKey);
    } catch (err) {
        return res.status(401).json({
            message: 'Refresh token expired or invalid'
        });
    }
    if(decoded.user !== userName) {
        return res.status(401).json({
            message: 'Invalid refresh token'
        });
    }

    // re-read the role from the DB rather than trusting the old token's claim,
    // so a promotion/demotion since the last login takes effect on refresh
    const currentUser = await accessService.getByUserName(userName);
    if(!currentUser) {
        return res.status(401).json({
            message: 'The userName does not exist'
        });
    }

    const tokens = await creatTokenPair({ user: userName, role: currentUser.role }, keyStore.publicKey, keyStore.privateKey);
    await keyTokenService.rotateRefreshToken({ userName, oldRefreshToken: refreshToken, newRefreshToken: tokens.refreshToken });

    return res.status(200).json({
        message: 'Refresh token success',
        tokens
    });
});

module.exports = {
    creatTokenPair,
    authentication,
    handlerRefreshToken
}