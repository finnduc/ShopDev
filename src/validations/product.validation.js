const Joi = require('joi');

const PRODUCT_TYPES = ['Keyboard', 'Mouse', 'Headphone', 'ComputerMonitor', 'Loudspeaker'];

const create = Joi.object({
    product_type: Joi.string().valid(...PRODUCT_TYPES).required(),
    product_name: Joi.string().min(1).max(200).required(),
    product_thumb: Joi.string().required(),
    product_description: Joi.string().allow('').max(2000),
    product_price: Joi.number().min(0).required(),
    product_quantity: Joi.number().integer().min(0).required(),
    product_attributes: Joi.object().required(),
    product_variations: Joi.array().optional()
});

const update = Joi.object({
    product_type: Joi.string().valid(...PRODUCT_TYPES).required(),
    product_name: Joi.string().min(1).max(200),
    product_thumb: Joi.string(),
    product_description: Joi.string().allow('').max(2000),
    product_price: Joi.number().min(0),
    product_quantity: Joi.number().integer().min(0),
    product_attributes: Joi.object(),
    product_variations: Joi.array()
}).min(1);

module.exports = {
    create,
    update
};
