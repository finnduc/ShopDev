const checkoutService = require('../services/checkout.service');
const { CREATED, OK } = require('../core/success.respone');
const { isAdmin } = require('../auth/rbac');

class orderController {
  checkoutReview = async ( req , res , next ) => {
    new OK({
      message: 'Checkout review success',
      metadata: await checkoutService.checkoutReview({
        userId: req.user,
        shop_order_ids: req.body.shop_order_ids
      })
    }).send(res);
  }

  order = async ( req , res , next ) => {
    new CREATED({
      message: 'Order created success',
      metadata: await checkoutService.orderByUser({
        userId: req.user,
        shop_order_ids: req.body.shop_order_ids,
        address: req.body.address
      })
    }).send(res);
  }

  getOrders = async ( req , res , next ) => {
    new OK({
      message: 'Get orders success',
      metadata: await checkoutService.getOrdersByUser(req.user)
    }).send(res);
  }

  getOrderById = async ( req , res , next ) => {
    new OK({
      message: 'Get order success',
      metadata: await checkoutService.getOrderById({
        userId: req.user,
        orderId: req.params.orderId,
        isAdmin: isAdmin(req)
      })
    }).send(res);
  }

  cancelOrder = async ( req , res , next ) => {
    new OK({
      message: 'Order cancelled success',
      metadata: await checkoutService.cancelOrder({
        userId: req.user,
        orderId: req.params.orderId,
        isAdmin: isAdmin(req)
      })
    }).send(res);
  }
}

module.exports = new orderController();
