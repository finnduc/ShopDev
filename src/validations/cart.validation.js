const Joi = require('joi');

const addToCart = Joi.object({
    product_id: Joi.string().required(),
    quantity: Joi.number().integer().min(1).default(1)
});

const updateCart = Joi.object({
    productId: Joi.string().required(),
    quantity: Joi.number().integer().min(0).required()
});

const deleteCart = Joi.object({
    productId: Joi.string().required()
});

module.exports = {
    addToCart,
    updateCart,
    deleteCart
};
