process.env.NODE_ENV = 'test';
process.env.DB_NAME = 'shopDEV_test';
require('dotenv').config();

const request = require('supertest');
const mongoose = require('mongoose');
const redisClient = require('../src/helpers/redis');
const app = require('../src/app');
const apiKeyModel = require('../src/models/apiKey.model');
const userModel = require('../src/models/user.model');
const cartModel = require('../src/models/cart.model');
const { product } = require('../src/models/product.model');

const API_KEY = 'test-api-key-for-jest-3';
const userA = { userName: 'jestcartA', email: 'jestcartA@example.com', password: 'jestpass123' };
const userB = { userName: 'jestcartB', email: 'jestcartB@example.com', password: 'jestpass123' };

let tokenA, tokenB, productId1, productId2;

const authHeaders = (user, token) => ({
    'x-api-key': API_KEY,
    'x-client-id': user.userName,
    authorization: token
});

beforeAll(async () => {
    await mongoose.connection.asPromise();
    await apiKeyModel.deleteMany({ key: API_KEY });
    await apiKeyModel.create({ key: API_KEY, permissions: ['0000'], status: true });
    await userModel.deleteMany({ email: { $in: [userA.email, userB.email] } });
    await product.deleteMany({ product_name: /^Jest cart product/ });

    for (const user of [userA, userB]) {
        await request(app).post('/api/v1/user/signup').set('x-api-key', API_KEY).send(user);
    }
    const loginA = await request(app).post('/api/v1/user/login').set('x-api-key', API_KEY)
        .send({ userNameOrEmail: userA.email, password: userA.password });
    tokenA = loginA.body.tokens.accessToken;

    const loginB = await request(app).post('/api/v1/user/login').set('x-api-key', API_KEY)
        .send({ userNameOrEmail: userB.email, password: userB.password });
    tokenB = loginB.body.tokens.accessToken;

    const p1 = await product.create({
        product_name: 'Jest cart product 1', product_thumb: 'x', product_price: 50,
        product_quantity: 10, product_type: 'Mouse', product_attributes: {}, isPublished: true, isDraft: false
    });
    const p2 = await product.create({
        product_name: 'Jest cart product 2', product_thumb: 'x', product_price: 30,
        product_quantity: 10, product_type: 'Mouse', product_attributes: {}, isPublished: true, isDraft: false
    });
    productId1 = p1._id.toString();
    productId2 = p2._id.toString();
});

afterAll(async () => {
    await cartModel.deleteMany({ cart_user_id: { $in: [userA.userName, userB.userName] } });
    await product.deleteMany({ product_name: /^Jest cart product/ });
    await userModel.deleteMany({ email: { $in: [userA.email, userB.email] } });
    await apiKeyModel.deleteMany({ key: API_KEY });
    await mongoose.connection.close();
    await redisClient.quit();
});

describe('Cart API', () => {
    test('adding the same product twice accumulates quantity (not duplicated / not lost)', async () => {
        await request(app).post('/api/v1/cart/addToCart').set(authHeaders(userA, tokenA))
            .send({ product_id: productId1, quantity: 2 });

        const res = await request(app).post('/api/v1/cart/addToCart').set(authHeaders(userA, tokenA))
            .send({ product_id: productId1, quantity: 3 });

        expect(res.status).toBe(201);
        expect(res.body.metadata.cart_products).toHaveLength(1);
        expect(res.body.metadata.cart_products[0].quantity).toBe(5);
        expect(res.body.metadata.cart_count_product).toBe(5);

        // the increment must actually persist to the DB, not just the in-memory response
        const persisted = await cartModel.findOne({ cart_user_id: userA.userName }).lean();
        expect(persisted.cart_products[0].quantity).toBe(5);
    });

    test('updateCart with quantity=0 removes only that product, not the whole collection', async () => {
        await request(app).post('/api/v1/cart/addToCart').set(authHeaders(userA, tokenA))
            .send({ product_id: productId2, quantity: 1 });

        const res = await request(app).post('/api/v1/cart/updateCart').set(authHeaders(userA, tokenA))
            .send({ productId: productId2, quantity: 0 });

        expect(res.status).toBe(200);
        expect(res.body.metadata.cart_products.find(p => p.product_id === productId2)).toBeUndefined();
        // product 1 must be untouched
        expect(res.body.metadata.cart_products.find(p => p.product_id === productId1).quantity).toBe(5);
    });

    test('a user cannot see or modify another user\'s cart', async () => {
        const getRes = await request(app).get('/api/v1/cart/getListCarts').set(authHeaders(userB, tokenB));
        expect(getRes.status).toBe(200);
        expect(getRes.body.metadata).toBeNull();

        const updateRes = await request(app).post('/api/v1/cart/updateCart').set(authHeaders(userB, tokenB))
            .send({ productId: productId1, quantity: 99 });
        expect(updateRes.status).toBe(404);

        const stillA = await request(app).get('/api/v1/cart/getListCarts').set(authHeaders(userA, tokenA));
        expect(stillA.body.metadata.cart_products[0].quantity).toBe(5);
    });

    test('updateCart for a product not in the cart returns 404', async () => {
        const res = await request(app).post('/api/v1/cart/updateCart').set(authHeaders(userA, tokenA))
            .send({ productId: new mongoose.Types.ObjectId().toString(), quantity: 1 });
        expect(res.status).toBe(404);
    });

    test('deleteCart removes the product from the cart', async () => {
        const res = await request(app).post('/api/v1/cart/deleteCart').set(authHeaders(userA, tokenA))
            .send({ productId: productId1 });

        expect(res.status).toBe(200);
        expect(res.body.metadata.cart_products).toHaveLength(0);
    });
});
