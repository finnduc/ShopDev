const CartModel = require("../cart.model");

const findCartByUser = async (userId) => {
    return await CartModel.findOne({ cart_user_id: userId, cart_state: 'active' });
};

const recountCart = (cart) => {
    cart.cart_count_product = cart.cart_products.reduce((sum, p) => sum + p.quantity, 0);
    // cart_products is an untyped Array, so Mongoose can't auto-detect mutations
    // to properties of its elements (e.g. item.quantity += x) - must flag manually.
    cart.markModified('cart_products');
};

// increments quantity if the product is already in the cart, otherwise adds it
const upsertCartItem = async ({ userId, product }) => {
    const { product_id, quantity, price } = product;

    let cart = await findCartByUser(userId);
    if (!cart) {
        cart = new CartModel({ cart_user_id: userId, cart_products: [] });
    }

    const item = cart.cart_products.find(p => p.product_id === product_id);
    if (item) {
        item.quantity += quantity;
    } else {
        cart.cart_products.push({ product_id, quantity, price });
    }

    recountCart(cart);
    return await cart.save();
};

// sets the absolute quantity of a product already in the cart
const setCartItemQuantity = async ({ userId, productId, quantity }) => {
    const cart = await findCartByUser(userId);
    if (!cart) return null;

    const item = cart.cart_products.find(p => p.product_id === productId);
    if (!item) return null;

    item.quantity = quantity;
    recountCart(cart);
    return await cart.save();
};

const removeCartItem = async ({ userId, productId }) => {
    const cart = await findCartByUser(userId);
    if (!cart) return null;

    cart.cart_products = cart.cart_products.filter(p => p.product_id !== productId);
    recountCart(cart);
    return await cart.save();
};

module.exports = {
    findCartByUser,
    upsertCartItem,
    setCartItemQuantity,
    removeCartItem
};
