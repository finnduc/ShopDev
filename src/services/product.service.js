const { model } = require('mongoose');
const { BadRequestError } = require('../core/error.respone');
const { product , keyboard , mouse, headphone, computermonitor, loudspeaker } = require('../models/product.model');
const { findAllDraftForShop,
    publishProductByShop ,
    findAllPublishForShop ,
    unPublishProductByShop ,
    searchProductByUser ,
    findAllProducts ,
    findProducts,
    updateProductById,
    invalidateProductCaches,
} = require('../models/repositories/product.repo');
const checkPayloadProduct = require('../utils/checkProduct.utils');
const { insertInventory } = require('../models/repositories/inventory.repo');


class ProductFactory {
    // type, payload => mydata
    static async create( type , payload ) {
        try {
        switch( type ) {
            case 'Keyboard' :
                const keyboardInstance = new Keyboard(payload);
                return await keyboardInstance.createProduct();
            case 'Mouse' :
                const mouseInstance = new Mouse(payload);
                return await mouseInstance.createProduct();
            case 'Headphone' :
                const headphoneInstance = new Headphone(payload);
                return await headphoneInstance.createProduct();
            case 'ComputerMonitor' :
                const computerMonitorInstance = new ComputerMonitor(payload);
                return await computerMonitorInstance.createProduct();
            case 'Loudspeaker' :
                const loudspeakerInstance = new Loudspeaker(payload);
                return await loudspeakerInstance.createProduct();
        }}
        catch(error) {
            throw new BadRequestError('Error from ProductFactory');
        }
    }

    // put
    static async publishProductByShop({ product_shop , product_id }) {
        return await publishProductByShop({ product_shop , product_id });
    }

    static async unPublishProductByShop({ product_shop , product_id }) {
        return await unPublishProductByShop({ product_shop , product_id });
    }
    //END PUT

    //patch
    static async update( type , product_id , payload ) {
        const checkPayload = checkPayloadProduct(payload);
        switch( type ) {
            case 'Keyboard' :
                const keyboardInstance = new Keyboard( checkPayload );
                return await keyboardInstance.updateProduct( product_id );
            case 'Mouse' :
                const mouseInstance = new Mouse( checkPayload );
                return await mouseInstance.updateProduct( product_id );
            case 'Headphone' :
                const headphoneInstance = new Headphone( checkPayload );
                return await headphoneInstance.updateProduct( product_id );
            case 'ComputerMonitor' :
                const computerMonitorInstance = new ComputerMonitor( checkPayload );
                return await computerMonitorInstance.updateProduct( product_id );
            case 'Loudspeaker' :
                const loudspeakerInstance = new Loudspeaker( checkPayload );
                return await loudspeakerInstance.updateProduct( product_id );
        }
    }

    //query
    static async findAllDraftForShop( { product_shop , limit = 50 , skip = 0} ) {
        console.log(product_shop);
        const query = { product_shop , isDraft: true };
        return await findAllDraftForShop({ query , limit , skip });
    }

    static async findAllPublishForShop({ product_shop , limit = 50 , skip = 0} ) {
        const query = { product_shop , isPublished: true };
        return await findAllPublishForShop({ query , limit , skip }); 
    }

    static async searchProduct ({keySearch}) {
        return searchProductByUser({keySearch});
    }

    static async findAllProducts ({ limit = 50 , sort = 'ctime' , page = 1 , filter = { isPublished : true }}) {
        return await findAllProducts({limit, sort , filter , page , select : ['product_name' , 'product_price' , 'product_shop' , 'product_thumb']});
    }

    static async findProducts ({ product_id }) {
        return await findProducts({ product_id , unselect : ['__v'] });
    }
};

class Product {
    constructor({ 
        product_name,
        product_thumb,
        product_description,
        product_price,
        product_type,
        product_shop,
        product_attributes,
        product_quantity
    }){
        this.product_name = product_name;
        this.product_thumb = product_thumb;
        this.product_description = product_description;
        this.product_price = product_price;
        this.product_type = product_type;
        this.product_shop = product_shop,
        this.product_attributes = product_attributes;
        this.product_quantity = product_quantity;
    }

    // created product
    async createProduct( product_id ) {
        const createNewProduct  =  await product.create({...this , _id: product_id});
        if(createNewProduct) {
            await insertInventory({
                productId: createNewProduct._id,
                shopId: this.product_shop,
                stock: this.product_quantity,
            });
            await invalidateProductCaches();
        }

        return createNewProduct;
    }

    // update product
    async updateProducts ( product_id , payload ) {
        return await updateProductById({ product_id , payload , model: product });
    }
}

class Keyboard extends Product {
    async createProduct() {
        const newKeyboard = await keyboard.create({
            ...this.product_attributes,
            product_shop: this.product_shop
        });
        if(!newKeyboard) {
        console.log('Failed to create keyboard with attributes:', this.product_attributes);
        throw new BadRequestError('Error from createProduct');
}
        const newProduct = await super.createProduct(newKeyboard._id);
        if(!newProduct) {
            throw new BadRequestError('Error from createProduct');
        }

        return newProduct;
    }

    // update
    async updateProduct ( product_id ) {
        // remove attributes have null, undefine
        const objectParams = this

        if(objectParams.product_attributes) {
            await updateProductById({ product_id , payload : objectParams.product_attributes  , model: keyboard} )
        }

        const updateProduct = await super.updateProducts( product_id , objectParams );
        return updateProduct;
    }
}

class Mouse extends Product {
    async createProduct() {
        const newMouse = await mouse.create({
            ...this.product_attributes,
            product_shop: this.product_shop
        });
        console.log(this.product_shop);
        if(!newMouse) {
            throw new BadRequestError('Error from createProduct');
        }
        const newProduct = await super.createProduct(newMouse._id);
        if(!newProduct) {
            throw new BadRequestError('Error from createProduct');
        }

        return newProduct;
    }


    // update
    async updateProduct ( product_id ) {
        // remove attributes have null, undefine
        const objectParams = this

        if(objectParams.product_attributes) {
            await updateProductById({ product_id , payload : objectParams.product_attributes  , model: mouse} )
        }

        const updateProduct = await super.updateProducts( product_id , objectParams );
        return updateProduct;
    }
}

class Headphone extends Product {
    async createProduct() {
        const newHeadphone = await headphone.create({
            ...this.product_attributes,
            product_shop: this.product_shop
        });
        console.log(this.product_shop);
        if(!newHeadphone) {
            throw new BadRequestError('Error from createProduct');
        }
        const newProduct = await super.createProduct(newHeadphone._id);
        if(!newProduct) {
            throw new BadRequestError('Error from createProduct');
        }

        return newProduct;
    }


    //update
    async updateProduct ( product_id ) {
        // remove attributes have null, undefine
        const objectParams = this

        if(objectParams.product_attributes) {
            await updateProductById({ product_id , payload : objectParams.product_attributes  , model: headphone} )
        }

        const updateProduct = await super.updateProducts( product_id , objectParams );
        return updateProduct;
    }
}

class ComputerMonitor extends Product {
    async createProduct() {
        const newComputerMonitor = await computermonitor.create({
            ...this.product_attributes,
            product_shop: this.product_shop
        });
        console.log(this.product_shop);
        if(!newComputerMonitor) {
            throw new BadRequestError('Error from createProduct');
        }
        const newProduct = await super.createProducts(newComputerMonitor._id);
        if(!newProduct) {
            throw new BadRequestError('Error from createProduct');
        }

        return newProduct;
    }

    // update
    async updateProduct ( product_id ) {
        // remove attributes have null, undefine
        const objectParams = this

        if(objectParams.product_attributes) {
            await updateProductById({ product_id , payload : objectParams.product_attributes  , model: computermonitor} )
        }

        const updateProduct = await super.updateProducts( product_id , objectParams );
        return updateProduct;
    }
}

class Loudspeaker extends Product {
    async createProduct() {
        const newLoudspeaker = await loudspeaker.create({
            ...this.product_attributes,
            product_shop: this.product_shop
        });
        console.log(this.product_shop);
        if(!newLoudspeaker) {
            throw new BadRequestError('Error from createProduct');
        }
        const newProduct = await super.createProduct(newLoudspeaker._id);
        if(!newProduct) {
            throw new BadRequestError('Error from createProduct');
        }
        return newProduct;
    }

    // update
    async updateProduct ( product_id ) {
        // remove attributes have null, undefine
        const objectParams = this

        if(objectParams.product_attributes) {
            await updateProductById({ product_id , payload : objectParams.product_attributes  , model: loudspeaker} )
        }

        const updateProduct = await super.updateProducts( product_id , objectParams );
        return updateProduct;
    }
};


module.exports = ProductFactory;