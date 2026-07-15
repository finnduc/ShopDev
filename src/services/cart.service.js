/**
 * key features:
 * - addToCart
 * - update quantity of a product in cart
 * - get cart
 * - delete product in cart
 */

const CartModel = require("../models/cart.model");
const { getProductsById } = require("../models/repositories/product.repo");
const { BadRequestError, NotFoundRequestError } = require("../core/error.respone");
const { findCartByUser, upsertCartItem, setCartItemQuantity, removeCartItem } = require("../models/repositories/cart.repo");

class cartService {

    static async addToCart({ userId, product }) {
        const { product_id, quantity = 1 } = product || {};
        if (!product_id) {
            throw new BadRequestError('product_id is required', 400);
        }

        const foundProduct = await getProductsById(product_id);
        if (!foundProduct) {
            throw new NotFoundRequestError('Product not found', 404);
        }

        return await upsertCartItem({
            userId,
            product: { product_id, quantity, price: foundProduct.product_price }
        });
    }

    // set the absolute quantity of a product already in the cart;
    // quantity <= 0 removes the product from the cart
    static async updateQuantityInCart({ userId, productId, quantity }) {
        if (!productId || typeof quantity !== 'number') {
            throw new BadRequestError('productId and quantity are required', 400);
        }

        if (quantity <= 0) {
            const updated = await removeCartItem({ userId, productId });
            if (!updated) throw new NotFoundRequestError('Cart not found', 404);
            return updated;
        }

        const updated = await setCartItemQuantity({ userId, productId, quantity });
        if (!updated) throw new NotFoundRequestError('Product not in cart', 404);
        return updated;
    }

    static async getListUserCart(userId) {
        return await CartModel.findOne({
            cart_user_id: userId,
            cart_state: 'active'
        }).lean();
    }

    static async deleteUserCart({ userId, productId }) {
        const updated = await removeCartItem({ userId, productId });
        if (!updated) throw new NotFoundRequestError('Cart not found', 404);
        return updated;
    }

}

module.exports = cartService;
