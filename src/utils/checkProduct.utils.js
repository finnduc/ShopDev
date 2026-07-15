

const checkPayloadProduct = (product) => {
    for (const key in product) {
        // Check for null or undefined values at the root level
        if (product[key] === null || product[key] === undefined) {
            delete product[key];
        }

        // If the key is 'product_attributes', check its nested properties
        if (key === 'product_attributes') {
            const attributes = product[key];
            for (const attrKey in attributes) {
                if (attributes[attrKey] === null || attributes[attrKey] === undefined) {
                    delete attributes[attrKey];
                }
            }
        }
    }
    return product;
};

module.exports = checkPayloadProduct;