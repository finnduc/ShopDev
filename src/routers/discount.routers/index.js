const express = require('express');
const DiscountController = require('../../controllers/discount.controller');
const { authentication } = require('../../auth/authUtils');
const { requireRole } = require('../../auth/rbac');
const asyncHandler = require('../../helpers/asyncHandle');
const validate = require('../../helpers/validate');
const discountValidation = require('../../validations/discount.validation');
const router = express.Router();

const requireShop = requireRole('shop', 'admin');


/**
 * @openapi
 * /api/v1/discount/listDiscountProduct:
 *   get:
 *     tags: [Discount]
 *     summary: List products a discount code applies to (public)
 *     security: [{ ApiKeyAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: code
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: shopName
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *     responses:
 *       200: { description: Products the code applies to }
 *       404: { description: Discount code not found }
 */
router.get('/listDiscountProduct' , asyncHandler(DiscountController.getAllDiscountCodeProducts)) // get all discount code avaliable with products

router.use(authentication);

/**
 * @openapi
 * /api/v1/discount/create:
 *   post:
 *     tags: [Discount]
 *     summary: Create a discount code for the authenticated shop
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, desc, value, code, start_date, end_date, max_user, applies_to]
 *             properties:
 *               name: { type: string }
 *               desc: { type: string }
 *               type: { type: string, enum: [fixed_amount, percentage] }
 *               value: { type: number }
 *               max_value: { type: number, description: "cap on the discount amount, 0 = no cap" }
 *               code: { type: string }
 *               start_date: { type: string, format: date-time }
 *               end_date: { type: string, format: date-time }
 *               max_user: { type: integer, description: "total redemptions allowed" }
 *               max_uses_per_user: { type: integer }
 *               min_order_value: { type: number }
 *               is_active: { type: boolean }
 *               applies_to: { type: string, enum: [all, specific] }
 *               products_ids: { type: array, items: { type: string } }
 *     responses:
 *       201: { description: Discount code created }
 *       400: { description: Validation error or duplicate active code }
 */
router.post('/create', requireShop, validate(discountValidation.create), asyncHandler(DiscountController.createDiscountCode)); // create discount code

/**
 * @openapi
 * /api/v1/discount/update:
 *   patch:
 *     tags: [Discount]
 *     summary: Update a discount code owned by the authenticated shop
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [codeId, updateFields]
 *             properties:
 *               codeId: { type: string }
 *               updateFields: { type: object }
 *     responses:
 *       200: { description: Discount code updated }
 *       404: { description: Discount code not found }
 */
router.patch('/update', requireShop, validate(discountValidation.update), asyncHandler(DiscountController.updateDiscount)); // update discount code

/**
 * @openapi
 * /api/v1/discount/listDiscountShop:
 *   get:
 *     tags: [Discount]
 *     summary: List the authenticated shop's active discount codes
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *     responses:
 *       200: { description: Discount codes for this shop }
 */
router.get('/listDiscountShop' , requireShop, asyncHandler(DiscountController.getAllDiscountCodeShop)) // get all discount code of a shop

/**
 * @openapi
 * /api/v1/discount/amount:
 *   post:
 *     tags: [Discount]
 *     summary: Apply a discount code and compute the discounted total (consumes one usage slot)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [codeId, shopName, products]
 *             properties:
 *               codeId: { type: string }
 *               shopName: { type: string }
 *               products:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [quantity, price]
 *                   properties:
 *                     product_id: { type: string }
 *                     quantity: { type: integer }
 *                     price: { type: number }
 *     responses:
 *       201: { description: "{ totalOrder, discount, totalPrice }" }
 *       400: { description: Code inactive, expired, exhausted, or minimum order not met }
 *       404: { description: Discount code not found }
 */
router.post('/amount' , validate(discountValidation.apply), asyncHandler(DiscountController.applyDiscountCode)) // apply discount code

/**
 * @openapi
 * /api/v1/discount/cancel:
 *   post:
 *     tags: [Discount]
 *     summary: Undo the authenticated user's previous use of a discount code
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [codeId, shopName]
 *             properties:
 *               codeId: { type: string }
 *               shopName: { type: string }
 *     responses:
 *       200: { description: Usage cancelled }
 *       400: { description: This code was not used by you }
 *       404: { description: Discount code not found }
 */
router.post('/cancel', validate(discountValidation.cancel), asyncHandler(DiscountController.cancelDiscount)); // cancel discount usage

/**
 * @openapi
 * /api/v1/discount/deleteDiscount:
 *   post:
 *     tags: [Discount]
 *     summary: Delete a discount code owned by the authenticated shop
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [codeId]
 *             properties:
 *               codeId: { type: string }
 *     responses:
 *       200: { description: Discount code deleted }
 *       404: { description: Discount code not found }
 */
router.post('/deleteDiscount' , requireShop, validate(discountValidation.deleteDiscount), asyncHandler(DiscountController.deleteDiscount)) // delete Discount


module.exports = router;
