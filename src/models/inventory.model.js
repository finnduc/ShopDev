const { model , Schema , Types } = require('mongoose') ;

const DOCUMENTT_NAME = 'Inventory';
const COLLECTION_NAME = 'Inventories';

const inventorySchema = new Schema({
    inven_productId: { type : Schema.Types.ObjectId , ref: 'Product' },
    inven_location: { type : String , default: 'unknow' }, // nguồn gốc
    inven_stock: { type : Number , required: true }, // số lượng tồn
    inven_shop: { type : String },
    inven_reservations: { type : Array , default: [] } // đặt trước
    /*
    cartId,
    stock
    createdOn
    **/
} , {
    timestamps: true,
    collection: COLLECTION_NAME
});

module.exports = {
    inventory : model(DOCUMENTT_NAME, inventorySchema),
};