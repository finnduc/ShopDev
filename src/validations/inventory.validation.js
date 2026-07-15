const Joi = require('joi');

const restock = Joi.object({
    quantity: Joi.number().integer().min(1).required()
});

module.exports = {
    restock
};
