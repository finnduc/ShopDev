const express = require('express');
const { apiKey, permission } = require('../auth/checkAuth');
const router = express.Router();

// check ApiKey, ...
router.use(apiKey);

// check permission ApiKey
router.use(permission('0000'));

router.use('/api/v1/shop', require('./shop.routers/index'));
router.use('/api/v1/user', require('./access.routers/index'));
router.use('/api/v1/discount', require('./discount.routers/index'));
router.use('/api/v1/cart', require('./cart.routers/index'));
router.use('/api/v1/order' , require('./order.routers/index'));
router.use('/api/v1/inventory' , require('./inventory.routers/index'));

module.exports = router;