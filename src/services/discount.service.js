
/**
 * Discount service
 * 1 - Generation discount code [shop | admin]
 * 2 - Get discount amount [user]
 * 3 - Get all discount codes [user | shop]
 * 4 - verify discount code
 * 5 - delete discount code [admin | shop]
 * 6 - cancel discount [user]
 */

const { BadRequestError, NotFoundRequestError, ForbiddenRequestError } = require("../core/error.respone");
const { discount } = require("../models/discount.model")
const { findAllDiscountCodeUnSelect } = require("../models/repositories/discount.repo");
const ProductService = require("./product.service");
const { getCache, setCache, delCache } = require("../helpers/cache");

const DISCOUNT_LOOKUP_TTL = 60;
const discountLookupKey = (shopName, code) => `discount:lookup:${shopName}:${code}`;

class DiscountService {
    static async createDiscountCode( payload ) {
        const {
            name,
            desc,
            type,
            value,
            max_value,
            code,
            start_date,
            end_date,
            max_user,
            max_uses_per_user,
            min_order_value,
            is_active,
            applies_to,
            products_ids,
            shopName
        } = payload;

        if ( new Date(start_date) >= new Date(end_date) ) {
            throw new BadRequestError('Discount code start date must be before end date' , 400);
        }

        // create discount code cos ton tai hay khong
        const foundDiscount = await discount.findOne({
            discount_code: code,
            discount_shopId: shopName
        }).lean();
        if( foundDiscount && foundDiscount.discount_is_active ) {
            throw new BadRequestError('Discount code already exists' , 400);
        }

        // create discount code
        // usage counters always start from zero server-side, never trust client input for these
        // (the findOne check above is a fast-path; the unique partial index on the model is
        // the real guard against a concurrent duplicate create - caught below)

        let newDiscount;
        try {
            newDiscount = await discount.create({
                discount_name : name,
                discount_desc : desc,
                discount_type : type,
                discount_value : value,
                discount_code : code,
                discount_start_date : new Date(start_date),
                discount_end_date : new Date(end_date),
                discount_max_value : max_value,
                discount_max_user : max_user,
                discount_user_count : 0,
                discount_users_used : [],
                discount_max_uses_per_user : max_uses_per_user || 5,
                discount_min_order_value : min_order_value || 0,
                discount_shopId : shopName,
                discount_is_active : is_active ?? true,
                discount_applies_to : applies_to,
                discount_products_ids : applies_to === "all" ? [] : products_ids,
            })
        } catch (error) {
            if (error.code === 11000) {
                throw new BadRequestError('Discount code already exists' , 400);
            }
            throw error;
        }

        await delCache(discountLookupKey(shopName, code));

        return newDiscount;
    }

    static async updateDiscountCode({ codeId, shopName, updateFields = {} }) {
        const foundDiscount = await discount.findOne({
            discount_code: codeId,
            discount_shopId: shopName
        });

        if (!foundDiscount) throw new NotFoundRequestError('Discount code not found', 404);

        const ALLOWED_FIELDS = [
            'discount_name', 'discount_desc', 'discount_type', 'discount_value',
            'discount_max_value', 'discount_start_date', 'discount_end_date',
            'discount_max_user', 'discount_max_uses_per_user', 'discount_min_order_value',
            'discount_is_active', 'discount_applies_to', 'discount_products_ids'
        ];

        for (const field of ALLOWED_FIELDS) {
            if (updateFields[field] !== undefined) {
                foundDiscount[field] = updateFields[field];
            }
        }

        if (foundDiscount.discount_start_date >= foundDiscount.discount_end_date) {
            throw new BadRequestError('Discount code start date must be before end date', 400);
        }

        const saved = await foundDiscount.save();
        await delCache(discountLookupKey(shopName, codeId));
        return saved;
    }

    // get All discount code avaliable with products
    static async getAllDiscountCodeProducts( payload) {
        const code = payload.code;
        const limit = payload.limit;
        const page = payload.page;
        const shopName = payload.shopName;
        const cacheKey = discountLookupKey(shopName, code);

        let foundDiscount = await getCache(cacheKey);
        if (!foundDiscount) {
            foundDiscount = await discount.findOne({
                discount_code: code,
                discount_shopId: shopName
            }).lean();
            if (foundDiscount) {
                await setCache(cacheKey, foundDiscount, DISCOUNT_LOOKUP_TTL);
            }
        }

        if( !foundDiscount ) {
            throw new NotFoundRequestError('Discount code not found' , 404);
        }

        let products
        const { discount_products_ids, discount_applies_to } = foundDiscount;
        if( discount_applies_to === 'all' ) {
            products = await ProductService.findAllProducts({
                filter: {
                    product_shop: shopName,
                    isPublished: true
                },
                limit,
                page,
                sort: 'ctime',
                select: ['product_name']
            });
        }

        if( discount_applies_to === 'specific' ) {
            products = await ProductService.findAllProducts({
                filter: {
                    isPublished: true,
                    _id: { $in: discount_products_ids }
                },
                limit,
                page,
                sort: 'ctime',
                select: ['product_name']
            });
        }

        return products;
    }

    // get All discount codes belonging to a shop
    static async getAllDiscountCodeShop( payload ) {
        const shopName = payload.shopName;
        const limit = payload.limit;
        const page = payload.page;
        const discounts = await findAllDiscountCodeUnSelect({
            limit,
            page,
            filter: {
                discount_shopId: shopName,
                discount_is_active: true
            },
            unSelect: ['__v', 'discount_shopId'],
            model: discount
        });

        return discounts;
    }

    /**
     * apply discount code: validates all limits, then consumes one usage slot
    */
    static async getDiscountAmont(payload) {
        const { codeId, shopName , userId , products } = payload;
        const foundDiscount = await discount.findOne({
            discount_code: codeId,
            discount_shopId: shopName
        });

        if( !foundDiscount ) {
            throw new NotFoundRequestError('Discount code not found' , 404);
        }

        const { discount_is_active ,
            discount_max_user ,
            discount_user_count,
            discount_users_used,
            discount_min_order_value ,
            discount_max_uses_per_user ,
            discount_start_date ,
            discount_end_date ,
            discount_max_value,
            discount_type ,
            discount_value} = foundDiscount;

        if(!discount_is_active) {
            throw new BadRequestError('Discount code is not active' , 400);
        }

        if( new Date() < new Date(discount_start_date) || new Date() > new Date(discount_end_date) ) {
            throw new BadRequestError('Discount code has expired or not started yet' , 400);
        }

        if( discount_max_user > 0 && discount_user_count >= discount_max_user ) {
            throw new BadRequestError('Discount code has been fully redeemed' , 400);
        }

        if( discount_max_uses_per_user > 0 ) {
            const usedByThisUser = discount_users_used.filter(id => id === userId).length;
            if( usedByThisUser >= discount_max_uses_per_user ) {
                throw new BadRequestError('You have used this discount code the maximum number of times' , 400);
            }
        }

        // check xem co tồn tại gia tri toi thieu hay khong
        const totalOrder = (products || []).reduce((acc , product) => {
            return acc + (product.quantity * product.price)
        } , 0)

        if( discount_min_order_value > 0 && totalOrder < discount_min_order_value ) {
            throw new BadRequestError(`Order must be at least ${discount_min_order_value} to use this code` , 400);
        }

        let discountAmount = 0;
        if( discount_type === 'fixed_amount') {
            discountAmount = discount_value;
        }
        if(discount_type === 'percentage') {
            discountAmount = (totalOrder * discount_value)/100
        }
        if( discount_max_value > 0 ) {
            discountAmount = Math.min(discountAmount, discount_max_value);
        }
        discountAmount = Math.min(discountAmount, totalOrder);

        // consume one usage slot
        foundDiscount.discount_user_count += 1;
        foundDiscount.discount_users_used.push(userId);
        foundDiscount.markModified('discount_users_used');
        await foundDiscount.save();

        return {
            totalOrder,
            discount : discountAmount,
            totalPrice : totalOrder - discountAmount
        }
    }

    // xóa discount code
    static async deleteDiscountcode( payload ) {
        const { codeId , shopName } = payload
        const foundDiscount = await discount.findOne({
            discount_code: codeId,
            discount_shopId: shopName
        }).lean();

        if( !foundDiscount) throw new NotFoundRequestError('Discount code not found', 404);

        const deletedDiscount = await discount.findOneAndDelete({
            discount_code: codeId,
            discount_shopId: shopName
        });

        await delCache(discountLookupKey(shopName, codeId));

        return deletedDiscount;
    }

    // undo a previously consumed usage slot
    static async cancelDiscountcode ({ codeId , shopName , userId }) {
        const foundDiscount = await discount.findOne({
            discount_code: codeId,
            discount_shopId: shopName
        });

        if( !foundDiscount) throw new NotFoundRequestError('Discount code not found', 404);

        const usedIndex = foundDiscount.discount_users_used.indexOf(userId);
        if( usedIndex === -1 ) {
            throw new BadRequestError('This discount code was not used by you', 400);
        }

        foundDiscount.discount_users_used.splice(usedIndex, 1);
        foundDiscount.discount_user_count = Math.max(0, foundDiscount.discount_user_count - 1);
        foundDiscount.markModified('discount_users_used');

        return await foundDiscount.save();
    }
}

module.exports = DiscountService;
