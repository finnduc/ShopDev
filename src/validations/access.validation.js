const Joi = require('joi');

const signUp = Joi.object({
    userName: Joi.string().alphanum().min(3).max(30).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(72).required(),
    // 'admin' is never self-assignable at signup - only granted via the role-promotion endpoint
    role: Joi.string().valid('user', 'shop').default('user'),
});

const login = Joi.object({
    userNameOrEmail: Joi.string().required(),
    password: Joi.string().required(),
});

const verify = Joi.object({
    codeVerify: Joi.string().length(6).required(),
});

const updateRole = Joi.object({
    role: Joi.string().valid('user', 'shop', 'admin').required(),
});

module.exports = {
    signUp,
    login,
    verify,
    updateRole
};
