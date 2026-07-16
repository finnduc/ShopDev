const DiscountService = require("../services/discount.service");
const { CREATED, OK } = require("../core/success.respone");
const { isAdmin } = require("../auth/rbac");

// admins may target another shop's discount by passing shopName explicitly;
// everyone else is always scoped to their own
const resolveShopName = (req) => (isAdmin(req) && req.body.shopName) ? req.body.shopName : req.user;

class DiscountController {
    createDiscountCode = async (req, res, next) => {
        new CREATED({
            message: 'Create new discount code success',
            metadata: await DiscountService.createDiscountCode({
                ...req.body,
                shopName: req.user
            })
        }).send(res);
    }

    updateDiscount = async (req, res, next) => {
        new OK({
            message: 'Update discount code success',
            metadata: await DiscountService.updateDiscountCode({
                codeId: req.body.codeId,
                shopName: resolveShopName(req),
                updateFields: req.body.updateFields
            })
        }).send(res);
    }

    getAllDiscountCodeProducts = async (req, res, next) => {
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 100);

        new OK({
            message: 'Get all discount code success',
            metadata: await DiscountService.getAllDiscountCodeProducts({
                code: req.query.code,
                shopName: req.query.shopName,
                page,
                limit
            })
        }).send(res);
    }

    getAllDiscountCodeShop = async (req, res, next) => {
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 100);

        new OK({
            message: 'Get all discount code success',
            metadata: await DiscountService.getAllDiscountCodeShop({
                shopName: req.user,
                page,
                limit
            })
        }).send(res);
    }

    applyDiscountCode = async (req, res, next) => {
        new CREATED({
            message: 'Apply discount code success',
            metadata: await DiscountService.getDiscountAmont({
                ...req.body,
                userId: req.user
            })
        }).send(res);
    }

    deleteDiscount = async (req, res, next) => {
        new OK({
            message: 'Delete discount code success',
            metadata: await DiscountService.deleteDiscountcode({
                codeId: req.body.codeId,
                shopName: resolveShopName(req)
            })
        }).send(res);
    }

    cancelDiscount = async (req, res, next) => {
        new OK({
            message: 'Cancel discount code success',
            metadata: await DiscountService.cancelDiscountcode({
                codeId: req.body.codeId,
                shopName: req.body.shopName,
                userId: req.user
            })
        }).send(res);
    }
}

module.exports = new DiscountController();
