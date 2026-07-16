const crypto = require('crypto');
const mongoose = require('mongoose');
const { BadRequestError, NotFoundRequestError } = require('../core/error.respone');
const orderModel = require('../models/order.model');
const { checkProductByServer } = require('../models/repositories/product.repo');
const InventoryService = require('./inventory.service');

/*
payload: {
    userId: 'duckim123',
    shop_order_ids: [
        {
            shop_id: 'shopUserName',
            items_products: [
                { product_id: '...', quantity: 1 }
            ]
        }
    ]
}
*/

class CheckoutService {
    static async checkoutReview({ userId, shop_order_ids }) {
        if (!Array.isArray(shop_order_ids) || !shop_order_ids.length) {
            throw new BadRequestError('shop_order_ids is required', 400);
        }

        const checkoutOrder = {
            totalPrice: 0, // tong tien hang
            priceShip: 0, // phi van chuyen
            totalApplyDiscount: 0, // tong tien discount thanh toan
            totalCheckout: 0 // tong tien thanh toan
        };
        const shop_order_ids_new = []; // cap nhat lai shop_order_ids

        for (const shopOrder of shop_order_ids) {
            const { shop_id, items_products = [] } = shopOrder;

            const checkedProducts = await checkProductByServer(items_products);
            if (!checkedProducts.length || checkedProducts.includes(undefined)) {
                throw new NotFoundRequestError('One or more products in the order were not found', 404);
            }

            const priceRaw = checkedProducts.reduce((sum, item) => sum + item.price * item.quantity, 0);
            checkoutOrder.totalPrice += priceRaw;

            shop_order_ids_new.push({
                shop_id,
                shop_discount: [],
                priceRaw,
                priceApplyDiscount: priceRaw,
                items_products: checkedProducts
            });
        }

        checkoutOrder.totalCheckout = checkoutOrder.totalPrice + checkoutOrder.priceShip - checkoutOrder.totalApplyDiscount;

        return { shop_order_ids, shop_order_ids_new, checkoutOrder };
    }

    static async orderByUser({ userId, shop_order_ids, address }) {
        if (!address) {
            throw new BadRequestError('address is required', 400);
        }

        // price lookup reads outside the transaction: no writes yet, nothing to roll back
        const { shop_order_ids_new, checkoutOrder } = await CheckoutService.checkoutReview({ userId, shop_order_ids });

        const order_id = crypto.randomUUID();

        const session = await mongoose.startSession();
        try {
            let newOrder;
            await session.withTransaction(async () => {
                // reserve (decrement) stock for every line item; if any item is out of
                // stock this throws and the whole transaction (including earlier
                // reservations in this same order) is rolled back atomically
                for (const shopOrder of shop_order_ids_new) {
                    for (const item of shopOrder.items_products) {
                        await InventoryService.reserve({
                            productId: item.productId,
                            quantity: item.quantity,
                            reservationId: order_id
                        }, session);
                    }
                }

                const created = await orderModel.create([{
                    order_id,
                    shop_order_ids: shop_order_ids_new,
                    adddress: address,
                    totalPrice: checkoutOrder.totalPrice,
                    totalApplyDiscount: checkoutOrder.totalApplyDiscount,
                    payment: { method: 'COD', status: 'pending' },
                    user: userId,
                    code: crypto.randomBytes(4).toString('hex').toUpperCase(),
                    status: 'pending'
                }], { session });
                newOrder = created[0];
            });
            return newOrder;
        } finally {
            await session.endSession();
        }
    }

    static async getOrdersByUser(userId) {
        return await orderModel.find({ user: userId }).sort({ createdAt: -1 }).lean();
    }

    static async getOrderById({ userId, orderId, isAdmin = false }) {
        const filter = { _id: orderId };
        if (!isAdmin) {
            filter.user = userId;
        }
        const order = await orderModel.findOne(filter).lean();
        if (!order) {
            throw new NotFoundRequestError('Order not found', 404);
        }
        return order;
    }

    static async cancelOrder({ userId, orderId, isAdmin = false }) {
        const session = await mongoose.startSession();
        try {
            let order;
            await session.withTransaction(async () => {
                const filter = { _id: orderId, status: 'pending' };
                if (!isAdmin) {
                    filter.user = userId;
                }
                order = await orderModel.findOneAndUpdate(
                    filter,
                    { status: 'cancelled' },
                    { new: true, session }
                );
                if (!order) {
                    throw new BadRequestError('Order not found or can no longer be cancelled', 400);
                }

                for (const shopOrder of order.shop_order_ids) {
                    for (const item of shopOrder.items_products) {
                        await InventoryService.release({
                            productId: item.productId,
                            quantity: item.quantity,
                            reservationId: order.order_id
                        }, session);
                    }
                }
            });
            return order;
        } finally {
            await session.endSession();
        }
    }
}

module.exports = CheckoutService;
