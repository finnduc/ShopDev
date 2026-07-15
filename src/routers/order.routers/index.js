const express = require('express');
const orderController = require('../../controllers/order.controller');
const { authentication } = require('../../auth/authUtils');
const asyncHandler = require('../../helpers/asyncHandle');
const validate = require('../../helpers/validate');
const orderValidation = require('../../validations/order.validation');
const router = express.Router();


router.use(authentication);

/**
 * @openapi
 * components:
 *   schemas:
 *     ShopOrderIds:
 *       type: array
 *       items:
 *         type: object
 *         required: [shop_id, items_products]
 *         properties:
 *           shop_id: { type: string }
 *           items_products:
 *             type: array
 *             items:
 *               type: object
 *               required: [product_id, quantity]
 *               properties:
 *                 product_id: { type: string }
 *                 quantity: { type: integer, minimum: 1 }
 *
 * /api/v1/order/checkout/review:
 *   post:
 *     tags: [Order]
 *     summary: Preview order totals (real prices looked up server-side, no order created)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [shop_order_ids]
 *             properties:
 *               shop_order_ids: { $ref: '#/components/schemas/ShopOrderIds' }
 *     responses:
 *       200: { description: "{ shop_order_ids_new, checkoutOrder }" }
 *       404: { description: One or more products not found }
 */
router.post('/checkout/review', validate(orderValidation.checkoutReview), asyncHandler(orderController.checkoutReview));

/**
 * @openapi
 * /api/v1/order/checkout:
 *   post:
 *     tags: [Order]
 *     summary: Place a Cash-on-Delivery (COD) order
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [shop_order_ids, address]
 *             properties:
 *               shop_order_ids: { $ref: '#/components/schemas/ShopOrderIds' }
 *               address: { type: object, description: "Shipping address, free-form" }
 *     responses:
 *       201: { description: Order created with status "pending" and payment method COD }
 */
router.post('/checkout', validate(orderValidation.order), asyncHandler(orderController.order));

/**
 * @openapi
 * /api/v1/order:
 *   get:
 *     tags: [Order]
 *     summary: List the authenticated user's orders
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     responses:
 *       200: { description: Orders, newest first }
 */
router.get('/', asyncHandler(orderController.getOrders));

/**
 * @openapi
 * /api/v1/order/{orderId}:
 *   get:
 *     tags: [Order]
 *     summary: Get one of the authenticated user's orders by id
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Order detail }
 *       404: { description: Order not found }
 */
router.get('/:orderId', asyncHandler(orderController.getOrderById));

/**
 * @openapi
 * /api/v1/order/{orderId}/cancel:
 *   patch:
 *     tags: [Order]
 *     summary: Cancel a pending order
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Order cancelled }
 *       400: { description: Order not found or no longer cancellable }
 */
router.patch('/:orderId/cancel', asyncHandler(orderController.cancelOrder));

module.exports = router;
