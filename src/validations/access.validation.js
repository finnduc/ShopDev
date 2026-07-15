const Joi = require('joi');

const signUp = Joi.object({
    userName: Joi.string().alphanum().min(3).max(30).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(72).required(),
});

const login = Joi.object({
    userNameOrEmail: Joi.string().required(),
    password: Joi.string().required(),
});

const verify = Joi.object({
    codeVerify: Joi.string().length(6).required(),
});

module.exports = {
    signUp,
    login,
    verify
};
