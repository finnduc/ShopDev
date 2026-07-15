const { CREATED, OK } = require('../core/success.respone');
const CartService = require('../services/cart.service');

class CartController {
    addToCart = async (req , res , next ) => {
        new CREATED({
            message: 'Add to cart success',
            metadata: await CartService.addToCart({ userId: req.user, product: req.body })
        }).send(res);
    }

    // update quantity of product in cart
    updateCart = async (req , res , next ) => {
        new OK({
            message: 'Update cart success',
            metadata: await CartService.updateQuantityInCart({
                userId: req.user,
                productId: req.body.productId,
                quantity: req.body.quantity
            })
        }).send(res);
    }

    // delete product in cart

    deleteCart = async (req , res , next ) => {
        new OK({
            message: 'Delete cart success',
            metadata: await CartService.deleteUserCart({ userId: req.user, productId: req.body.productId })
        }).send(res);
    }

    // get list cart
    getListCart = async (req , res , next ) => {
        new OK({
            message: 'Get list cart success',
            metadata: await CartService.getListUserCart(req.user)
        }).send(res);
    }

}

module.exports = new CartController();
