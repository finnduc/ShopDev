const { inventory } = require('../inventory.model');

const insertInventory = async ({
    productId, shopId, stock, location = 'unknow'
}, session) => {
    return await inventory.create([{
        inven_productId: productId,
        inven_shop: shopId,
        inven_stock: stock,
        inven_location: location
    }], { session }).then(docs => docs[0]);
};

const getInventoryByProduct = async (productId) => {
    return await inventory.findOne({ inven_productId: productId }).lean();
};

// atomically decrements stock only if enough is available - prevents overselling under concurrent orders
const reserveInventory = async ({ productId, quantity, reservationId }, session) => {
    return await inventory.findOneAndUpdate(
        { inven_productId: productId, inven_stock: { $gte: quantity } },
        {
            $inc: { inven_stock: -quantity },
            $push: { inven_reservations: { reservationId, stock: quantity, createdOn: new Date() } }
        },
        { new: true, session }
    );
};

// returns previously reserved stock, e.g. when an order is cancelled
const releaseInventory = async ({ productId, quantity, reservationId }, session) => {
    return await inventory.findOneAndUpdate(
        { inven_productId: productId },
        {
            $inc: { inven_stock: quantity },
            $pull: { inven_reservations: { reservationId } }
        },
        { new: true, session }
    );
};

// shop increases stock (restock)
const addStock = async ({ productId, quantity }) => {
    return await inventory.findOneAndUpdate(
        { inven_productId: productId },
        { $inc: { inven_stock: quantity } },
        { new: true }
    );
};

module.exports = {
    insertInventory,
    getInventoryByProduct,
    reserveInventory,
    releaseInventory,
    addStock
}
