const { model , Schema } = require('mongoose') ;

const DOCUMENT_NAME = 'Order';
const COLLECTION_NAME = 'Orders';

const orderSchema = new Schema({
    order_id: { type: String, required: true },
    shop_order_ids: { type: Array, required: true },
    adddress: { type: Schema.Types.Mixed, required: true },
    totalPrice: { type: Number, required: true },
    totalApplyDiscount: { type: Number, required: true },
    payment: { type: Object, default: {} },
    user: { type: String, required: true, index: true },
    code: { type: String, required: true },
    status: { type: String, default: 'pending', enum: ['pending', 'confirmed', 'shipped', 'cancelled'] },
    message: { type: String },
    createdOn: { type: Date, default: Date.now },
    updatedOn: { type: Date, default: Date.now },
}, {
    timestamps: true,
    collection: COLLECTION_NAME
});

module.exports = model(DOCUMENT_NAME, orderSchema);