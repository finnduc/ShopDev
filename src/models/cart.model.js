// chức năng giỏ hàng, thêm số lượng sản phẩm vào giỏ hàng, bao gồm 
// bao gồm têm sản phẩm , giá tổng , số lượng sản phẩm, discription , check tồn kho, thì thông báo sản phẩm hết hạn , phân loại sản phẩm ( size , color , ... ) , attribute , ...

const mongoose = require('mongoose');
const { Schema, model } = mongoose;
const Types = Schema.Types;

const DOCUMENT_NAME = 'Cart';
const COLLECTION_NAME = 'Carts';

const cartSchema = new Schema({
    cart_state: {
        type: String,
        required: true,
        enum: ['active', 'completed', 'failed', 'pending'],
        default: 'active'
    },
    cart_products: {
        type: Array,
        required: true,
        default: []
    },
    cart_count_product: {
        type: Number,
        default: 0
    },
    cart_user_id: {
        type: String,
        required: true,
        index: true
    }

} , {
    collection: COLLECTION_NAME,
    timestamps: {
        createdAt: 'createdOn',
        updatedAt: 'modifiedOn'
    }
});

module.exports = model(DOCUMENT_NAME, cartSchema)
