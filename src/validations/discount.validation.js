const Joi = require('joi');

const create = Joi.object({
    name: Joi.string().required(),
    desc: Joi.string().required(),
    type: Joi.string().valid('fixed_amount', 'percentage').default('fixed_amount'),
    value: Joi.number().min(0).required(),
    max_value: Joi.number().min(0).default(0),
    code: Joi.string().required(),
    start_date: Joi.date().required(),
    end_date: Joi.date().required(),
    max_user: Joi.number().integer().min(0).required(),
    max_uses_per_user: Joi.number().integer().min(0).default(5),
    min_order_value: Joi.number().min(0).default(0),
    is_active: Joi.boolean().default(true),
    applies_to: Joi.string().valid('all', 'specific').required(),
    products_ids: Joi.array().items(Joi.string()).when('applies_to', {
        is: 'specific',
        then: Joi.array().min(1).required(),
        otherwise: Joi.array().optional()
    })
});

const update = Joi.object({
    codeId: Joi.string().required(),
    shopName: Joi.string(), // only honored for admin callers - see requireRole/isAdmin in the controller
    updateFields: Joi.object({
        discount_name: Joi.string(),
        discount_desc: Joi.string(),
        discount_type: Joi.string().valid('fixed_amount', 'percentage'),
        discount_value: Joi.number().min(0),
        discount_max_value: Joi.number().min(0),
        discount_start_date: Joi.date(),
        discount_end_date: Joi.date(),
        discount_max_user: Joi.number().integer().min(0),
        discount_max_uses_per_user: Joi.number().integer().min(0),
        discount_min_order_value: Joi.number().min(0),
        discount_is_active: Joi.boolean(),
        discount_applies_to: Joi.string().valid('all', 'specific'),
        discount_products_ids: Joi.array().items(Joi.string())
    }).min(1).required()
});

const apply = Joi.object({
    codeId: Joi.string().required(),
    shopName: Joi.string().required(),
    products: Joi.array().items(Joi.object({
        product_id: Joi.string(),
        quantity: Joi.number().integer().min(1).required(),
        price: Joi.number().min(0).required()
    })).min(1).required()
});

const deleteDiscount = Joi.object({
    codeId: Joi.string().required(),
    shopName: Joi.string() // only honored for admin callers - see requireRole/isAdmin in the controller
});

const cancel = Joi.object({
    codeId: Joi.string().required(),
    shopName: Joi.string().required()
});

module.exports = {
    create,
    update,
    apply,
    deleteDiscount,
    cancel
};
