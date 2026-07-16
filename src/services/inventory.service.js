const { BadRequestError, NotFoundRequestError, ForbiddenRequestError } = require('../core/error.respone');
const {
    getInventoryByProduct,
    reserveInventory,
    releaseInventory,
    addStock
} = require('../models/repositories/inventory.repo');

class InventoryService {
    static async getStock(productId) {
        const inv = await getInventoryByProduct(productId);
        if (!inv) {
            throw new NotFoundRequestError('Inventory record not found', 404);
        }
        return inv;
    }

    // decrements stock atomically; throws if not enough stock is available
    static async reserve({ productId, quantity, reservationId }, session) {
        const updated = await reserveInventory({ productId, quantity, reservationId }, session);
        if (!updated) {
            throw new BadRequestError(`Insufficient stock for product ${productId}`, 400);
        }
        return updated;
    }

    // returns stock previously taken by reserve()
    static async release({ productId, quantity, reservationId }, session) {
        return await releaseInventory({ productId, quantity, reservationId }, session);
    }

    static async restock({ productId, shopId, quantity, isAdmin = false }) {
        if (!quantity || quantity <= 0) {
            throw new BadRequestError('quantity must be a positive number', 400);
        }

        const inv = await getInventoryByProduct(productId);
        if (!inv) {
            throw new NotFoundRequestError('Inventory record not found', 404);
        }
        if (!isAdmin && inv.inven_shop !== shopId) {
            throw new ForbiddenRequestError('You do not own this product', 403);
        }

        return await addStock({ productId, quantity });
    }
}

module.exports = InventoryService;
