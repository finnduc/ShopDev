const { BadRequestError } = require('../core/error.respone');

const validate = (schema) => (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
        return next(new BadRequestError(error.details.map(d => d.message).join(', '), 400));
    }
    req.body = value;
    return next();
};

module.exports = validate;
