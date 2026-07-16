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
const { inventory } = require('../src/models/inventory.model');
const orderModel = require('../src/models/order.model');

const API_KEY = 'test-api-key-for-jest-5';
const shop = { userName: 'jestinvshop', email: 'jestinvshop@example.com', password: 'jestpass123', role: 'shop' };
const otherShop = { userName: 'jestinvother', email: 'jestinvother@example.com', password: 'jestpass123', role: 'shop' };

let shopToken, otherToken, productId;

const authHeaders = (user, token) => ({
    'x-api-key': API_KEY,
    'x-client-id': user.userName,
    authorization: token
});

beforeAll(async () => {
    await mongoose.connection.asPromise();
    await apiKeyModel.deleteMany({ key: API_KEY });
    await apiKeyModel.create({ key: API_KEY, permissions: ['0000'], status: true });
    await userModel.deleteMany({ email: { $in: [shop.email, otherShop.email] } });
    await product.deleteMany({ product_name: /^Jest inventory product/ });

    for (const user of [shop, otherShop]) {
        await request(app).post('/api/v1/user/signup').set('x-api-key', API_KEY).send(user);
    }
    const loginShop = await request(app).post('/api/v1/user/login').set('x-api-key', API_KEY)
        .send({ userNameOrEmail: shop.email, password: shop.password });
    shopToken = loginShop.body.tokens.accessToken;

    const loginOther = await request(app).post('/api/v1/user/login').set('x-api-key', API_KEY)
        .send({ userNameOrEmail: otherShop.email, password: otherShop.password });
    otherToken = loginOther.body.tokens.accessToken;

    const createRes = await request(app).post('/api/v1/shop/createProduct').set(authHeaders(shop, shopToken))
        .send({
            product_name: 'Jest inventory product', product_thumb: 'x', product_price: 50,
            product_quantity: 3, product_type: 'Mouse', product_attributes: { brand: 'Logitech' }
        });
    productId = createRes.body.metadata._id;
    await request(app).post(`/api/v1/shop/published/${productId}`).set(authHeaders(shop, shopToken));
});

afterAll(async () => {
    await orderModel.deleteMany({ user: shop.userName });
    await inventory.deleteMany({ inven_productId: productId });
    await product.deleteMany({ product_name: /^Jest inventory product/ });
    await userModel.deleteMany({ email: { $in: [shop.email, otherShop.email] } });
    await apiKeyModel.deleteMany({ key: API_KEY });
    await mongoose.connection.close();
    await redisClient.quit();
});

describe('Inventory API', () => {
    test('an inventory record is created with the right shop owner on product creation', async () => {
        const res = await request(app).get(`/api/v1/inventory/${productId}`).set(authHeaders(shop, shopToken));
        expect(res.status).toBe(200);
        expect(res.body.metadata.inven_stock).toBe(3);
        expect(res.body.metadata.inven_shop).toBe(shop.userName);
    });

    test('checkout beyond available stock is rejected and stock is untouched', async () => {
        const res = await request(app).post('/api/v1/order/checkout').set(authHeaders(shop, shopToken))
            .send({
                shop_order_ids: [{ shop_id: shop.userName, items_products: [{ product_id: productId, quantity: 10 }] }],
                address: { city: 'HN' }
            });
        expect(res.status).toBe(400);

        const stock = await request(app).get(`/api/v1/inventory/${productId}`).set(authHeaders(shop, shopToken));
        expect(stock.body.metadata.inven_stock).toBe(3);
    });

    test('placing an order within stock decrements inventory and records a reservation', async () => {
        const res = await request(app).post('/api/v1/order/checkout').set(authHeaders(shop, shopToken))
            .send({
                shop_order_ids: [{ shop_id: shop.userName, items_products: [{ product_id: productId, quantity: 2 }] }],
                address: { city: 'HN' }
            });
        expect(res.status).toBe(201);
        const orderId = res.body.metadata._id;

        const stock = await request(app).get(`/api/v1/inventory/${productId}`).set(authHeaders(shop, shopToken));
        expect(stock.body.metadata.inven_stock).toBe(1);
        expect(stock.body.metadata.inven_reservations).toHaveLength(1);

        // cancelling releases the reserved stock back
        const cancelRes = await request(app).patch(`/api/v1/order/${orderId}/cancel`).set(authHeaders(shop, shopToken));
        expect(cancelRes.status).toBe(200);

        const stockAfterCancel = await request(app).get(`/api/v1/inventory/${productId}`).set(authHeaders(shop, shopToken));
        expect(stockAfterCancel.body.metadata.inven_stock).toBe(3);
        expect(stockAfterCancel.body.metadata.inven_reservations).toHaveLength(0);
    });

    test('only the owning shop can restock; quantity must be positive', async () => {
        const forbidden = await request(app).post(`/api/v1/inventory/${productId}/restock`).set(authHeaders(otherShop, otherToken))
            .send({ quantity: 5 });
        expect(forbidden.status).toBe(403);

        const invalid = await request(app).post(`/api/v1/inventory/${productId}/restock`).set(authHeaders(shop, shopToken))
            .send({ quantity: -1 });
        expect(invalid.status).toBe(400);

        const ok = await request(app).post(`/api/v1/inventory/${productId}/restock`).set(authHeaders(shop, shopToken))
            .send({ quantity: 5 });
        expect(ok.status).toBe(200);
        expect(ok.body.metadata.inven_stock).toBe(8);
    });
});
