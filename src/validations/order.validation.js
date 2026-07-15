const Joi = require('joi');

const itemsProduct = Joi.object({
    product_id: Joi.string().required(),
    quantity: Joi.number().integer().min(1).required()
});

const shopOrder = Joi.object({
    shop_id: Joi.string().required(),
    items_products: Joi.array().items(itemsProduct).min(1).required()
});

const checkoutReview = Joi.object({
    shop_order_ids: Joi.array().items(shopOrder).min(1).required()
});

const order = Joi.object({
    shop_order_ids: Joi.array().items(shopOrder).min(1).required(),
    address: Joi.object().min(1).required()
});

module.exports = {
    checkoutReview,
    order
};
