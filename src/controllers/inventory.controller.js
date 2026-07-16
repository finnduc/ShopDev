const { OK } = require('../core/success.respone');
const InventoryService = require('../services/inventory.service');
const { isAdmin } = require('../auth/rbac');

class InventoryController {
    getStock = async (req, res, next) => {
        new OK({
            message: 'Get stock success',
            metadata: await InventoryService.getStock(req.params.productId)
        }).send(res);
    }

    restock = async (req, res, next) => {
        new OK({
            message: 'Restock success',
            metadata: await InventoryService.restock({
                productId: req.params.productId,
                shopId: req.user,
                quantity: req.body.quantity,
                isAdmin: isAdmin(req)
            })
        }).send(res);
    }
}

module.exports = new InventoryController();
