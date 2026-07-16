const User = require('../models/user.model');

const createUser = async (data) => {
    return await User.create({
        firstName: data.firstName,
        lastName: data.lastName,
        userName: data.userName,
        email: data.email,
        password: data.password,
        role: data.role,
        confirmationCode: data.isConfirmation ?? false
    });
};

const getByEmail = async (email) => {
    return await User.findOne({ email }).lean();
};

const getByUserName = async (userName) => {
    return await User.findOne({ userName }).lean();
};

const getPassword = async (data) => {
    const user = await User.findOne(
        data.email ? { email: data.email } : { userName: data.userName }
    ).select('password').lean();
    return user ? user.password : null;
};

const deleteUser = async (email) => {
    return await User.deleteOne({ email });
};

const updateConfirmation = async (userName) => {
    return await User.updateOne({ userName }, { confirmationCode: true });
};

const countByRole = async (role) => {
    return await User.countDocuments({ role });
};

const updateRole = async (userName, role) => {
    return await User.findOneAndUpdate({ userName }, { role }, { new: true }).lean();
};

const getConfirmation = async (email) => {
    const user = await User.findOne({ email }).select('confirmationCode').lean();
    return user ? user.confirmationCode : null;
};

const getConfirmationByData = async (data) => {
    const user = await User.findOne(
        data.email ? { email: data.email } : { userName: data.userName }
    ).select('confirmationCode').lean();
    return user ? user.confirmationCode : null;
};

const getUser = async (data) => {
    return await User.findOne(
        data.email ? { email: data.email } : { userName: data.userName }
    ).lean();
};

module.exports = {
    getByEmail,
    getByUserName,
    getPassword,
    deleteUser,
    createUser,
    updateConfirmation,
    getConfirmation,
    getUser,
    getConfirmationByData,
    countByRole,
    updateRole
};
