
const { product , keyboard , mouse , headphone , computermonitor , loudspeaker } = require('../product.model');
const { Types } = require('mongoose');
const getSelectData = require('../../utils/getdata');
const { getCache, setCache, delCache, getCacheVersion, bumpCacheVersion } = require('../../helpers/cache');

const PRODUCT_LIST_NAMESPACE = 'product:list';
const LIST_TTL = 30; // short TTL: bounds staleness even if an invalidation path is missed
const DETAIL_TTL = 60;

// bumps the list/search cache version (invalidates every cached page/sort/filter
// combination at once) and, if a specific product changed, evicts its detail cache too
const invalidateProductCaches = async (productId) => {
    await bumpCacheVersion(PRODUCT_LIST_NAMESPACE);
    if (productId) {
        await delCache(`product:detail:${productId}`);
    }
};

const findAllDraftForShop = async ({ query , limit , skip }) => {
    return await product.find(query).populate('product_shop', 'name email userName').sort({ updateAt: -1 }).skip(skip).limit(limit).lean().exec();
}

const searchProductByUser = async ({ keySearch }) => {
    const version = await getCacheVersion(PRODUCT_LIST_NAMESPACE);
    const cacheKey = `product:search:v${version}:${keySearch}`;

    const cached = await getCache(cacheKey);
    if (cached) return cached;

    const results = await product.find({
        isPublished: true,
        $text: {$search: keySearch}},{score: {$meta: 'textScore'}}).sort({score: {$meta: 'textScore'}}).lean();

    await setCache(cacheKey, results, LIST_TTL);
    return results;
}

const publishProductByShop = async ({ product_shop , product_id, isAdmin = false }) => {
    const filter = { _id: new Types.ObjectId(product_id) };
    if (!isAdmin) {
        filter.product_shop = product_shop;
    }
    const foundShop = await product.findOne(filter)
    if (!foundShop) return null;

    foundShop.isDraft = false;
    foundShop.isPublished = true;

    await foundShop.save();
    await invalidateProductCaches(product_id);

    return foundShop;
}

const unPublishProductByShop = async ({ product_shop , product_id, isAdmin = false }) => {
    const filter = { _id: new Types.ObjectId(product_id) };
    if (!isAdmin) {
        filter.product_shop = product_shop;
    }
    const foundShop = await product.findOne(filter)
    if (!foundShop) return null;

    foundShop.isDraft = true;
    foundShop.isPublished = false;

    await foundShop.save();
    await invalidateProductCaches(product_id);

    return foundShop;
}

const findAllProducts = async ({ limit, sort , page , filter , select }) => {
    const version = await getCacheVersion(PRODUCT_LIST_NAMESPACE);
    const cacheKey = `${PRODUCT_LIST_NAMESPACE}:v${version}:${JSON.stringify(filter)}:${page}:${limit}:${sort}`;

    const cached = await getCache(cacheKey);
    if (cached) return cached;

    const skip = (page - 1) * limit;
    const sortBy = sort === 'ctime' ? {_id: -1} : {_id: 1};
    const [products, totalDocuments] = await Promise.all([
        product.find(filter).sort(sortBy).skip(skip).limit(limit).select(getSelectData.getSelectData(select)).lean().exec(),
        product.countDocuments(filter)
    ]);

    const result = {
        products,
        page,
        limit,
        totalDocuments,
        totalPages: Math.ceil(totalDocuments / limit)
    };

    await setCache(cacheKey, result, LIST_TTL);
    return result;
};

const findProducts = async ({ product_id , unselect }) => {
    const cacheKey = `product:detail:${product_id}`;

    const cached = await getCache(cacheKey);
    if (cached) return cached;

    const result = await product.findById(product_id).select(getSelectData.getUnSelectData(unselect)).lean().exec();
    if (result) {
        await setCache(cacheKey, result, DETAIL_TTL);
    }
    return result;
};


const findAllPublishForShop = async ({ query , limit , skip }) => {
    return await product.find(query).populate('product_shop', 'name email userName').sort({ updateAt: -1}).skip(skip).limit(limit).lean().exec();
}

const updateProductById = async ({ product_id , payload , model , isNew = true , ownerContext }) => {
    const filter = { _id: new Types.ObjectId( product_id ) };
    // ownerContext scopes the update to the caller's own product unless they're an admin -
    // without this, any authenticated shop could edit (or reassign ownership of) another shop's product
    if (ownerContext && !ownerContext.isAdmin) {
        filter.product_shop = ownerContext.shopName;
    }
    const result = await model.findOneAndUpdate(filter, payload , { new: isNew });
    await invalidateProductCaches(product_id);
    return result;
};

const getProductsById = async ( productId ) => {
    return await product.findOne({ _id: productId }).lean();
}

const checkProductByServer = async ( products ) => {
    return await Promise.all(products.map( async product => {
        const foundProduct = await getProductsById(product.product_id);
        if (foundProduct) {
            return {
                price: foundProduct.product_price,
                quantity: product.quantity,
                productId: product.product_id
            };
        }
    }));
}

module.exports = {
    findAllDraftForShop,
    publishProductByShop,
    findAllPublishForShop,
    unPublishProductByShop,
    searchProductByUser,
    findProducts,
    findAllProducts,
    updateProductById,
    getProductsById,
    checkProductByServer,
    invalidateProductCaches
}
