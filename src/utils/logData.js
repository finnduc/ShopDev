const _ = require('lodash');

const logData = ( fields = [] , data ) => {
    const logData = _.pick(data, fields);
    return logData;
};

module.exports = logData;