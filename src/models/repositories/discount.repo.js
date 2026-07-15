const { getUnSelectData, getSelectData } = require("../../utils/getdata");

const findAllDiscountCodeUnSelect = async ({ limit = 50, page = 1, filter, unSelect , sort = 'ctime', model }) => {
    const skip = (page - 1) * limit;
    const sortBy = sort === 'ctime' ? {_id: -1} : {_id: 1};
    const documents = await model.find(filter).sort(sortBy).skip(skip).limit(limit).select(getUnSelectData(unSelect)).lean().exec();
    return documents;
}

const findAllDiscountCodeSelect = async ({
    limit = 50, page = 1, filter, Select , sort = 'ctime', model
}) => {
    const skip = (page - 1) * limit;
    const sortBy = sort === 'ctime' ? {_id: -1} : {_id: 1};
    const documents = await model.find(filter).sort(sortBy).skip(skip).limit(limit).select(getSelectData(Select)).lean().exec();
    return documents;
}

module.exports = {
    findAllDiscountCodeUnSelect,
    findAllDiscountCodeSelect
}