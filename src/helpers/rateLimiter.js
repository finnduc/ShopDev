const rateLimit = require('express-rate-limit');

const skip = () => process.env.NODE_ENV === 'test';

// Applied globally: generous limit, just a baseline defense.
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    skip,
    message: { message: 'Too many requests, please try again later.' }
});

// Applied to signup/login/verify: tight limit to slow down brute-force / credential stuffing.
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skip,
    message: { message: 'Too many attempts, please try again later.' }
});

module.exports = {
    apiLimiter,
    authLimiter
};
