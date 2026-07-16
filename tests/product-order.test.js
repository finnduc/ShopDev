process.env.NODE_ENV = 'test';
process.env.DB_NAME = 'shopDEV_test';
require('dotenv').config();

const request = require('supertest');
const mongoose = require('mongoose');
const redisClient = require('../src/helpers/redis');
const app = require('../src/app');
const apiKeyModel = require('../src/models/apiKey.model');
const userModel = require('../src/models/user.model');
const { product } = require('../src/models/product.model');
const orderModel = require('../src/models/order.model');

const API_KEY = 'test-api-key-for-jest-2';
const shopUser = {
    userName: 'jestshop1',
    email: 'jestshop1@example.com',
    password: 'jestpass123',
    role: 'shop'
};

let accessToken;
let productId;

beforeAll(async () => {
    await mongoose.connection.asPromise();
    await apiKeyModel.deleteMany({ key: API_KEY });
    await apiKeyModel.create({ key: API_KEY, permissions: ['0000'], status: true });
    await userModel.deleteMany({ email: shopUser.email });
    await product.deleteMany({ product_name: /^Jest keyboard/ });

    await request(app).post('/api/v1/user/signup').set('x-api-key', API_KEY).send(shopUser);
    const loginRes = await request(app)
        .post('/api/v1/user/login')
        .set('x-api-key', API_KEY)
        .send({ userNameOrEmail: shopUser.email, password: shopUser.password });
    accessToken = loginRes.body.tokens.accessToken;
});

afterAll(async () => {
    await product.deleteMany({ product_name: /^Jest keyboard/ });
    await orderModel.deleteMany({ user: shopUser.userName });
    await userModel.deleteMany({ email: shopUser.email });
    await apiKeyModel.deleteMany({ key: API_KEY });
    await mongoose.connection.close();
    await redisClient.quit();
});

const authHeaders = () => ({
    'x-api-key': API_KEY,
    'x-client-id': shopUser.userName,
    authorization: accessToken
});

describe('Product API', () => {
    test('creates a product with product_shop set from the authenticated user', async () => {
        const res = await request(app)
            .post('/api/v1/shop/createProduct')
            .set(authHeaders())
            .send({
                product_name: 'Jest keyboard 1',
                product_thumb: 'http://example.com/thumb.jpg',
                product_description: 'test',
                product_price: 100,
                product_quantity: 10,
                product_type: 'Keyboard',
                product_attributes: { brand: 'Keychron' }
            });

        expect(res.status).toBe(201);
        expect(res.body.metadata.product_shop).toBe(shopUser.userName);
        productId = res.body.metadata._id;
    });

    test('publishes the product', async () => {
        const res = await request(app)
            .post(`/api/v1/shop/published/${productId}`)
            .set(authHeaders());

        expect(res.status).toBe(201);
        expect(res.body.metadata).not.toBeNull();
        expect(res.body.metadata.isPublished).toBe(true);
    });

    test('lists published products with pagination metadata', async () => {
        const res = await request(app)
            .get('/api/v1/shop?limit=1&page=1')
            .set('x-api-key', API_KEY);

        expect(res.status).toBe(200);
        expect(res.body.metadata).toHaveProperty('totalDocuments');
        expect(res.body.metadata).toHaveProperty('totalPages');
        expect(res.body.metadata.products.length).toBeLessThanOrEqual(1);
    });

    test('finds the product via text search', async () => {
        const res = await request(app)
            .get('/api/v1/shop/search/Jest')
            .set('x-api-key', API_KEY);

        expect(res.status).toBe(200);
        expect(res.body.metadata.some(p => p._id === productId)).toBe(true);
    });
});

describe('Order API', () => {
    test('checkout review computes totals from server-side prices', async () => {
        const res = await request(app)
            .post('/api/v1/order/checkout/review')
            .set(authHeaders())
            .send({
                shop_order_ids: [{
                    shop_id: shopUser.userName,
                    items_products: [{ product_id: productId, quantity: 2 }]
                }]
            });

        expect(res.status).toBe(200);
        expect(res.body.metadata.checkoutOrder.totalPrice).toBe(200);
    });

    test('places a COD order and it is listed for the user', async () => {
        const res = await request(app)
            .post('/api/v1/order/checkout')
            .set(authHeaders())
            .send({
                shop_order_ids: [{
                    shop_id: shopUser.userName,
                    items_products: [{ product_id: productId, quantity: 1 }]
                }],
                address: { city: 'Ha Noi' }
            });

        expect(res.status).toBe(201);
        expect(res.body.metadata.payment.method).toBe('COD');
        expect(res.body.metadata.status).toBe('pending');

        const listRes = await request(app).get('/api/v1/order').set(authHeaders());
        expect(listRes.status).toBe(200);
        expect(listRes.body.metadata.some(o => o._id === res.body.metadata._id)).toBe(true);
    });

    test('rejects checkout for a non-existent product', async () => {
        const res = await request(app)
            .post('/api/v1/order/checkout/review')
            .set(authHeaders())
            .send({
                shop_order_ids: [{
                    shop_id: shopUser.userName,
                    items_products: [{ product_id: new mongoose.Types.ObjectId().toString(), quantity: 1 }]
                }]
            });

        expect(res.status).toBe(404);
    });
});
