const express = require('express');
const CartController = require('../../controllers/cart.controller');
const { authentication } = require('../../auth/authUtils');
const asyncHandler = require('../../helpers/asyncHandle');
const validate = require('../../helpers/validate');
const cartValidation = require('../../validations/cart.validation');
const router = express.Router();


// authentication
router.use(authentication);

/**
 * @openapi
 * /api/v1/cart/addToCart:
 *   post:
 *     tags: [Cart]
 *     summary: Add a product to the authenticated user's cart (or bump its quantity)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [product_id]
 *             properties:
 *               product_id: { type: string }
 *               quantity: { type: integer, minimum: 1, default: 1 }
 *     responses:
 *       201: { description: Cart updated }
 *       404: { description: Product not found }
 */
router.post('/addToCart', validate(cartValidation.addToCart), asyncHandler(CartController.addToCart)); // add to cart

/**
 * @openapi
 * /api/v1/cart/updateCart:
 *   post:
 *     tags: [Cart]
 *     summary: Set the quantity of a product in the cart (0 removes it)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId, quantity]
 *             properties:
 *               productId: { type: string }
 *               quantity: { type: integer, minimum: 0 }
 *     responses:
 *       200: { description: Cart updated }
 *       404: { description: Cart or product not found }
 */
router.post('/updateCart', validate(cartValidation.updateCart), asyncHandler(CartController.updateCart)); // update quantity of product in cart

/**
 * @openapi
 * /api/v1/cart/deleteCart:
 *   post:
 *     tags: [Cart]
 *     summary: Remove a product from the cart
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId]
 *             properties:
 *               productId: { type: string }
 *     responses:
 *       200: { description: Cart updated }
 *       404: { description: Cart not found }
 */
router.post('/deleteCart', validate(cartValidation.deleteCart), asyncHandler(CartController.deleteCart)); // delete product in cart

/**
 * @openapi
 * /api/v1/cart/getListCarts:
 *   get:
 *     tags: [Cart]
 *     summary: Get the authenticated user's active cart
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     responses:
 *       200: { description: The active cart, or null if none }
 */
router.get('/getListCarts', asyncHandler(CartController.getListCart)); // get list cart

module.exports = router;
