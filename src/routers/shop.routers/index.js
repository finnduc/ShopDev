const express = require('express');
const productControllers = require('../../controllers/product.controller');
const { authentication } = require('../../auth/authUtils');
const { requireRole } = require('../../auth/rbac');
const asyncHandler = require('../../helpers/asyncHandle');
const upload = require('../../helpers/upload');
const validate = require('../../helpers/validate');
const productValidation = require('../../validations/product.validation');
const router = express.Router();


// get list product by user

/**
 * @openapi
 * /api/v1/shop/search/{keySearch}:
 *   get:
 *     tags: [Product]
 *     summary: Full-text search published products
 *     security: [{ ApiKeyAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: keySearch
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Matching products, ranked by text score }
 */
router.get('/search/:keySearch', asyncHandler( productControllers.getSearchProductByUser)); // search product by user

/**
 * @openapi
 * /api/v1/shop:
 *   get:
 *     tags: [Product]
 *     summary: List published products (paginated)
 *     security: [{ ApiKeyAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [ctime] }
 *     responses:
 *       200: { description: "{ products, page, limit, totalDocuments, totalPages }" }
 */
router.get('', asyncHandler( productControllers.getAllProduct)); // get all product

/**
 * @openapi
 * /api/v1/shop/{product_id}:
 *   get:
 *     tags: [Product]
 *     summary: Get a single product by id
 *     security: [{ ApiKeyAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: product_id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Product detail }
 */
router.get('/:product_id', asyncHandler( productControllers.findProducts)); // get product by id

// authentication

router.use(authentication);
router.use(requireRole('shop', 'admin')); // everything below manages a shop's own catalog

// update product
router.patch('/:productId' , validate(productValidation.update), asyncHandler( productControllers.updateProduct)) // update product

/**
 * @openapi
 * /api/v1/shop/upload:
 *   post:
 *     tags: [Product]
 *     summary: Upload a product image (JPEG/PNG/WEBP, max 5MB)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image: { type: string, format: binary }
 *     responses:
 *       201: { description: "{ url }, use as product_thumb" }
 *       400: { description: Missing file or unsupported type }
 */
router.post('/upload', upload.single('image'), asyncHandler( productControllers.uploadImage)); // upload product image

/**
 * @openapi
 * /api/v1/shop/createProduct:
 *   post:
 *     tags: [Product]
 *     summary: Create a new product (as a draft)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [product_type, product_name, product_thumb, product_price, product_quantity, product_attributes]
 *             properties:
 *               product_type: { type: string, enum: [Keyboard, Mouse, Headphone, ComputerMonitor, Loudspeaker] }
 *               product_name: { type: string }
 *               product_thumb: { type: string, description: "URL, e.g. from /shop/upload" }
 *               product_description: { type: string }
 *               product_price: { type: number }
 *               product_quantity: { type: number }
 *               product_attributes: { type: object }
 *     responses:
 *       201: { description: Product created (as draft) }
 */
router.post('/createProduct', validate(productValidation.create), asyncHandler( productControllers.createProduct)); // create product

/**
 * @openapi
 * /api/v1/shop/published/{id}:
 *   post:
 *     tags: [Product]
 *     summary: Publish a draft product so it appears in listings/search
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       201: { description: Product published }
 */
router.post('/published/:id' , asyncHandler( productControllers.publishProduct)); // publish product

/**
 * @openapi
 * /api/v1/shop/unpublished/{id}:
 *   post:
 *     tags: [Product]
 *     summary: Unpublish a product (back to draft)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       201: { description: Product unpublished }
 */
router.post('/unpublished/:id' , asyncHandler( productControllers.unPublishProduct)); // unPublish product


// query

router.get('/drafts/all' , asyncHandler( productControllers.getAllDataDraftsShopFor)); // get all draft product
router.get('/published/all' , asyncHandler( productControllers.getAllDataPublishShopFor)); // get all publish product

module.exports = router;
