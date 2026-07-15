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
    static async reserve({ productId, quantity, reservationId }) {
        const updated = await reserveInventory({ productId, quantity, reservationId });
        if (!updated) {
            throw new BadRequestError(`Insufficient stock for product ${productId}`, 400);
        }
        return updated;
    }

    // returns stock previously taken by reserve()
    static async release({ productId, quantity, reservationId }) {
        return await releaseInventory({ productId, quantity, reservationId });
    }

    static async restock({ productId, shopId, quantity }) {
        if (!quantity || quantity <= 0) {
            throw new BadRequestError('quantity must be a positive number', 400);
        }

        const inv = await getInventoryByProduct(productId);
        if (!inv) {
            throw new NotFoundRequestError('Inventory record not found', 404);
        }
        if (inv.inven_shop !== shopId) {
            throw new ForbiddenRequestError('You do not own this product', 403);
        }

        return await addStock({ productId, quantity });
    }
}

module.exports = InventoryService;
