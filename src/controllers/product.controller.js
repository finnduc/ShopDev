
const { CREATED, OK } = require('../core/success.respone');
const { InternalServerError, BadRequestError } = require('../core/error.respone');
const ProductFactory = require('../services/product.service');

class productControllers {
  uploadImage = async ( req , res , next ) => {
    if (!req.file) {
      throw new BadRequestError('No image uploaded', 400);
    }
    new CREATED({
      message: 'Upload image success',
      metadata: { url: `/uploads/${req.file.filename}` }
    }).send(res);
  }

  createProduct = async ( req , res , next ) => {
    new CREATED({
      message: 'Create new product success',
      metadata: await ProductFactory.create( req.body.product_type , {
        ...req.body,
        product_shop : req.user
      })
    }).send(res);
  }

  publishProduct = async ( req , res , next ) => {
    console.log(req.params.id);
    console.log( req.user);
    new CREATED({
      message: 'Publish product success',
      metadata: await ProductFactory.publishProductByShop( {
        product_shop : req.user,
        product_id : req.params.id
      })
    }).send(res);
  }

  unPublishProduct = async ( req , res , next ) => {
    console.log(req.params.id);
    console.log( req.user);
    new CREATED({
      message: 'UnPublish product success',
      metadata: await ProductFactory.unPublishProductByShop( {
        product_shop : req.user,
        product_id : req.params.id
      })
    }).send(res);
  }

  // query
  getAllDataDraftsShopFor = async ( req, res , next ) => {
      console.log(req.body);
      console.log( 1, req.user);
      new OK ({
        message: 'get published success',
        metadata: await ProductFactory.findAllDraftForShop( {
          product_shop : req.user
        })
      }).send(res);
  }

  getAllDataPublishShopFor = async (req, res, next) => {
    console.log(req.body);
    console.log( 1, req.user);
    new OK ({
      message: 'get product success',
      metadata: await ProductFactory.findAllPublishForShop( {
        product_shop : req.user
      })
    }).send(res);
  }
  getSearchProductByUser = async (req, res, next) => {
    console.log(req.body);
    console.log( 1, req.user);
    new OK ({
      message: 'search product success',
      metadata: await ProductFactory.searchProduct(req.params)
    }).send(res);
  }

  getAllProduct = async (req , res , next ) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 100);
    const sort = req.query.sort === 'ctime' ? 'ctime' : undefined;

    new OK ({
      message: 'search all product success',
      metadata: await ProductFactory.findAllProducts({ page, limit, sort })
    }).send(res);
  }

  findProducts = async (req, res , next ) => {
    new OK ({
      message: 'get product success',
      metadata: await ProductFactory.findProducts({
        product_id : req.params.product_id
      })
    }).send(res);
  }
  // end query

  // update
  updateProduct = async (req, res, next) => {
    // console.log(req.params.productId);
    // console.log({
    //   ...req.body,
    //   product_shop : req.user
    //   });
    new OK ({
      message: 'update product success',
      metadata: await ProductFactory.update( req.body.product_type , req.params.productId ,
        {
        ...req.body,
        product_shop : req.user
        }
      )
    }).send(res);
  }
};

module.exports = new productControllers();