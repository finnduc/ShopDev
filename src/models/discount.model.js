const { model , Schema } = require('mongoose') ;

const DOCUMENTT_NAME = 'Discount';
const COLLECTION_NAME = 'discounts';

var discountSchema = new Schema({
    discount_name: { type: String, required: true }, // tên discount
    discount_desc: { type: String, required: true }, // mô tả discount
    discount_type: { type: String, default: 'fixed_amount' }, // percentage
    discount_value: { type: Number, required: true }, // 10.000
    discount_code: { type: String, required: true }, // discount code
    discount_start_date: { type: Date, required: true }, // 2022-01-01
    discount_end_date: { type: Date, required : true }, // 2022-01-31
    discount_max_value: { type: Number, required: true }, // giá trị giảm tối đa (cap), 0 = không giới hạn
    discount_max_user: { type: Number, required: true }, // số lượt sử dụng tối đa (tổng)
    discount_user_count: { type: Number, default: 0 }, // số lượt đã được sử dụng
    discount_users_used: { type: Array, default: [] }, // danh sách userId đã sử dụng (có thể lặp lại nếu dùng nhiều lần)
    discount_max_uses_per_user: { type: Number, default: 5 }, // số lượt tối đa mỗi user
    discount_min_order_value: { type: Number, default: 0 }, // giá trị đơn hàng tối thiểu
    discount_shopId: { type: String }, // userName shop

    discount_is_active: { type: Boolean, default: true }, // active discount
    discount_applies_to: { type: String, required: true, enum: ['all', 'specific'] }, // all: discount cho tất cả người dùng, specific: discount cho người dùng cụ thể
    discount_products_ids: { type: Array, default: [] }, // số sản phẩm được áp dụng discount
} , {
    timestamps: true,
    collection: COLLECTION_NAME
});

// enforce uniqueness at the DB level (the app-level check-then-create was a race condition):
// only ACTIVE discounts must have a unique code per shop, so a deactivated code can still be reissued
discountSchema.index(
    { discount_code: 1, discount_shopId: 1 },
    { unique: true, partialFilterExpression: { discount_is_active: true } }
);

module.exports = {
    discount: model(DOCUMENTT_NAME, discountSchema)
};

