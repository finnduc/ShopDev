process.env.NODE_ENV = 'test';
process.env.DB_NAME = 'shopDEV_test';
require('dotenv').config();

const request = require('supertest');
const mongoose = require('mongoose');
const redisClient = require('../src/helpers/redis');
const app = require('../src/app');
const apiKeyModel = require('../src/models/apiKey.model');
const userModel = require('../src/models/user.model');
const { discount } = require('../src/models/discount.model');

const API_KEY = 'test-api-key-for-jest-4';
const shop = { userName: 'jestdiscshop', email: 'jestdiscshop@example.com', password: 'jestpass123', role: 'shop' };
const buyer = { userName: 'jestdiscbuyer', email: 'jestdiscbuyer@example.com', password: 'jestpass123' }; // plain 'user' - discount apply/cancel must not require shop role

let shopToken, buyerToken;

const authHeaders = (user, token) => ({
    'x-api-key': API_KEY,
    'x-client-id': user.userName,
    authorization: token
});

beforeAll(async () => {
    await mongoose.connection.asPromise();
    await apiKeyModel.deleteMany({ key: API_KEY });
    await apiKeyModel.create({ key: API_KEY, permissions: ['0000'], status: true });
    await userModel.deleteMany({ email: { $in: [shop.email, buyer.email] } });
    await discount.deleteMany({ discount_shopId: shop.userName });

    for (const user of [shop, buyer]) {
        await request(app).post('/api/v1/user/signup').set('x-api-key', API_KEY).send(user);
    }
    const loginShop = await request(app).post('/api/v1/user/login').set('x-api-key', API_KEY)
        .send({ userNameOrEmail: shop.email, password: shop.password });
    shopToken = loginShop.body.tokens.accessToken;

    const loginBuyer = await request(app).post('/api/v1/user/login').set('x-api-key', API_KEY)
        .send({ userNameOrEmail: buyer.email, password: buyer.password });
    buyerToken = loginBuyer.body.tokens.accessToken;
});

afterAll(async () => {
    await discount.deleteMany({ discount_shopId: shop.userName });
    await userModel.deleteMany({ email: { $in: [shop.email, buyer.email] } });
    await apiKeyModel.deleteMany({ key: API_KEY });
    await mongoose.connection.close();
    await redisClient.quit();
});

const baseCode = {
    name: 'Test code', desc: 'desc', type: 'fixed_amount', value: 20, max_value: 0,
    start_date: '2026-01-01T00:00:00.000Z', end_date: '2026-12-31T00:00:00.000Z',
    max_user: 2, max_uses_per_user: 1, min_order_value: 0, applies_to: 'all'
};

describe('Discount API', () => {
    test('rejects start_date >= end_date', async () => {
        const res = await request(app).post('/api/v1/discount/create').set(authHeaders(shop, shopToken))
            .send({ ...baseCode, code: 'BADDATE', start_date: '2026-12-01T00:00:00.000Z', end_date: '2026-11-01T00:00:00.000Z' });
        expect(res.status).toBe(400);
    });

    test('allows creating a code with a future start_date', async () => {
        const res = await request(app).post('/api/v1/discount/create').set(authHeaders(shop, shopToken))
            .send({ ...baseCode, code: 'FUTURE1', start_date: '2027-01-01T00:00:00.000Z', end_date: '2027-02-01T00:00:00.000Z' });
        expect(res.status).toBe(201);
        expect(res.body.metadata.discount_user_count).toBe(0);
    });

    test('created code lists under the shop', async () => {
        await request(app).post('/api/v1/discount/create').set(authHeaders(shop, shopToken))
            .send({ ...baseCode, code: 'LIST1' });

        const res = await request(app).get('/api/v1/discount/listDiscountShop').set(authHeaders(shop, shopToken));
        expect(res.status).toBe(200);
        expect(res.body.metadata.some(d => d.discount_code === 'LIST1')).toBe(true);
    });

    test('applies a fixed_amount code and enforces per-user limit', async () => {
        await request(app).post('/api/v1/discount/create').set(authHeaders(shop, shopToken))
            .send({ ...baseCode, code: 'APPLY1' });

        const res = await request(app).post('/api/v1/discount/amount').set(authHeaders(buyer, buyerToken))
            .send({ codeId: 'APPLY1', shopName: shop.userName, products: [{ quantity: 2, price: 100 }] });

        expect(res.status).toBe(201);
        expect(res.body.metadata).toEqual({ totalOrder: 200, discount: 20, totalPrice: 180 });

        const second = await request(app).post('/api/v1/discount/amount').set(authHeaders(buyer, buyerToken))
            .send({ codeId: 'APPLY1', shopName: shop.userName, products: [{ quantity: 1, price: 100 }] });
        expect(second.status).toBe(400);
    });

    test('caps percentage discount at discount_max_value', async () => {
        await request(app).post('/api/v1/discount/create').set(authHeaders(shop, shopToken))
            .send({ ...baseCode, code: 'PCT1', type: 'percentage', value: 10, max_value: 50 });

        const res = await request(app).post('/api/v1/discount/amount').set(authHeaders(buyer, buyerToken))
            .send({ codeId: 'PCT1', shopName: shop.userName, products: [{ quantity: 1, price: 1000 }] });

        expect(res.status).toBe(201);
        expect(res.body.metadata.discount).toBe(50); // 10% of 1000 = 100, capped to 50
    });

    test('blocks further redemptions once discount_max_user is reached', async () => {
        await request(app).post('/api/v1/discount/create').set(authHeaders(shop, shopToken))
            .send({ ...baseCode, code: 'MAXED', max_user: 1 });

        await request(app).post('/api/v1/discount/amount').set(authHeaders(buyer, buyerToken))
            .send({ codeId: 'MAXED', shopName: shop.userName, products: [{ quantity: 1, price: 10 }] });

        const res = await request(app).post('/api/v1/discount/amount').set(authHeaders(shop, shopToken))
            .send({ codeId: 'MAXED', shopName: shop.userName, products: [{ quantity: 1, price: 10 }] });

        expect(res.status).toBe(400);
    });

    test('cancel returns a usage slot so the user can apply again', async () => {
        await request(app).post('/api/v1/discount/create').set(authHeaders(shop, shopToken))
            .send({ ...baseCode, code: 'CANCEL1' });

        await request(app).post('/api/v1/discount/amount').set(authHeaders(buyer, buyerToken))
            .send({ codeId: 'CANCEL1', shopName: shop.userName, products: [{ quantity: 1, price: 10 }] });

        const cancelRes = await request(app).post('/api/v1/discount/cancel').set(authHeaders(buyer, buyerToken))
            .send({ codeId: 'CANCEL1', shopName: shop.userName });
        expect(cancelRes.status).toBe(200);
        expect(cancelRes.body.metadata.discount_user_count).toBe(0);

        const reapply = await request(app).post('/api/v1/discount/amount').set(authHeaders(buyer, buyerToken))
            .send({ codeId: 'CANCEL1', shopName: shop.userName, products: [{ quantity: 1, price: 10 }] });
        expect(reapply.status).toBe(201);
    });

    test('updateDiscount toggles discount_is_active and blocks further apply', async () => {
        await request(app).post('/api/v1/discount/create').set(authHeaders(shop, shopToken))
            .send({ ...baseCode, code: 'TOGGLE1' });

        const updateRes = await request(app).patch('/api/v1/discount/update').set(authHeaders(shop, shopToken))
            .send({ codeId: 'TOGGLE1', updateFields: { discount_is_active: false } });
        expect(updateRes.status).toBe(200);
        expect(updateRes.body.metadata.discount_is_active).toBe(false);

        const applyRes = await request(app).post('/api/v1/discount/amount').set(authHeaders(buyer, buyerToken))
            .send({ codeId: 'TOGGLE1', shopName: shop.userName, products: [{ quantity: 1, price: 10 }] });
        expect(applyRes.status).toBe(400);
    });

    test('deleteDiscount removes the code', async () => {
        await request(app).post('/api/v1/discount/create').set(authHeaders(shop, shopToken))
            .send({ ...baseCode, code: 'DELETE1' });

        const delRes = await request(app).post('/api/v1/discount/deleteDiscount').set(authHeaders(shop, shopToken))
            .send({ codeId: 'DELETE1' });
        expect(delRes.status).toBe(200);

        const listRes = await request(app).get('/api/v1/discount/listDiscountShop').set(authHeaders(shop, shopToken));
        expect(listRes.body.metadata.some(d => d.discount_code === 'DELETE1')).toBe(false);
    });
});
