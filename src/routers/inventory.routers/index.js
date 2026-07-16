const express = require('express');
const InventoryController = require('../../controllers/inventory.controller');
const { authentication } = require('../../auth/authUtils');
const { requireRole } = require('../../auth/rbac');
const asyncHandler = require('../../helpers/asyncHandle');
const validate = require('../../helpers/validate');
const inventoryValidation = require('../../validations/inventory.validation');
const router = express.Router();


router.use(authentication);

/**
 * @openapi
 * /api/v1/inventory/{productId}:
 *   get:
 *     tags: [Inventory]
 *     summary: Get current stock for a product
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Inventory record }
 *       404: { description: Inventory record not found }
 */
router.get('/:productId', asyncHandler(InventoryController.getStock));

/**
 * @openapi
 * /api/v1/inventory/{productId}/restock:
 *   post:
 *     tags: [Inventory]
 *     summary: Increase stock for a product owned by the authenticated shop
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [quantity]
 *             properties:
 *               quantity: { type: integer, minimum: 1 }
 *     responses:
 *       200: { description: Stock updated }
 *       403: { description: You do not own this product }
 *       404: { description: Inventory record not found }
 */
router.post('/:productId/restock', requireRole('shop', 'admin'), validate(inventoryValidation.restock), asyncHandler(InventoryController.restock));

module.exports = router;
