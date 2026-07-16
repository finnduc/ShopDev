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

jest.setTimeout(30000); // RSA-4096 keygen on login is slow under a constrained test container

const API_KEY = 'test-api-key-for-jest-rbac';
const plainUser = { userName: 'jestrbacuser', email: 'jestrbacuser@example.com', password: 'jestpass123' };
const shopA = { userName: 'jestrbacshopa', email: 'jestrbacshopa@example.com', password: 'jestpass123', role: 'shop' };
const shopC = { userName: 'jestrbacshopc', email: 'jestrbacshopc@example.com', password: 'jestpass123', role: 'shop' };
// dedicated to the bootstrap-admin flow: promoting it invalidates its own session,
// so it must never be reused for anything else after that point
const bootstrapUser = { userName: 'jestrbacboot', email: 'jestrbacboot@example.com', password: 'jestpass123', role: 'shop' };

let plainToken, shopAToken, shopCToken, adminToken;

const authHeaders = (user, token) => ({
    'x-api-key': API_KEY,
    'x-client-id': user.userName,
    authorization: token
});

const login = async (user) => {
    const res = await request(app).post('/api/v1/user/login').set('x-api-key', API_KEY)
        .send({ userNameOrEmail: user.email, password: user.password });
    return res.body.tokens.accessToken;
};

beforeAll(async () => {
    await mongoose.connection.asPromise();
    await apiKeyModel.deleteMany({ key: API_KEY });
    await apiKeyModel.create({ key: API_KEY, permissions: ['0000'], status: true });
    await userModel.deleteMany({ email: { $in: [plainUser.email, shopA.email, shopC.email, bootstrapUser.email] } });
    await product.deleteMany({ product_name: /^Jest rbac product/ });

    for (const user of [plainUser, shopA, shopC, bootstrapUser]) {
        const res = await request(app).post('/api/v1/user/signup').set('x-api-key', API_KEY).send(user);
        expect(res.status).toBe(201);
    }
    plainToken = await login(plainUser);
    shopAToken = await login(shopA);
    shopCToken = await login(shopC);

    // bootstrap: promote a dedicated user to admin (relies on no admin existing yet in the test DB)
    const bootToken = await login(bootstrapUser);
    const bootstrapRes = await request(app).patch(`/api/v1/user/${bootstrapUser.userName}/role`)
        .set(authHeaders(bootstrapUser, bootToken)).send({ role: 'admin' });
    expect(bootstrapRes.status).toBe(200);
    adminToken = await login(bootstrapUser); // the promotion revoked bootToken - must log in again
}, 30000); // 4 logins each do RSA-4096 keygen + bcrypt - slow under a constrained test container

afterAll(async () => {
    await product.deleteMany({ product_name: /^Jest rbac product/ });
    await userModel.deleteMany({ email: { $in: [plainUser.email, shopA.email, shopC.email, bootstrapUser.email] } });
    await apiKeyModel.deleteMany({ key: API_KEY });
    await mongoose.connection.close();
    await redisClient.quit();
});

describe('Signup role selection', () => {
    test('cannot self-assign role=admin at signup', async () => {
        const res = await request(app).post('/api/v1/user/signup').set('x-api-key', API_KEY)
            .send({ userName: 'jestrbachacker', email: 'jestrbachacker@example.com', password: 'jestpass123', role: 'admin' });
        expect(res.status).toBe(400);
    });

    test('defaults to role=user when omitted', async () => {
        const payload = JSON.parse(Buffer.from(plainToken.split('.')[1], 'base64').toString());
        expect(payload.role).toBe('user');
    });
});

describe('Role gating on write routes', () => {
    test('a plain user cannot create a product', async () => {
        const res = await request(app).post('/api/v1/shop/createProduct').set(authHeaders(plainUser, plainToken))
            .send({
                product_type: 'Mouse', product_name: 'Jest rbac product 1', product_thumb: 'x',
                product_price: 10, product_quantity: 5, product_attributes: { brand: 'x' }
            });
        expect(res.status).toBe(403);
    });

    test('a shop user can create a product', async () => {
        const res = await request(app).post('/api/v1/shop/createProduct').set(authHeaders(shopA, shopAToken))
            .send({
                product_type: 'Mouse', product_name: 'Jest rbac product 1', product_thumb: 'x',
                product_price: 10, product_quantity: 5, product_attributes: { brand: 'x' }
            });
        expect(res.status).toBe(201);
    });

    test('a plain user cannot create a discount code', async () => {
        const res = await request(app).post('/api/v1/discount/create').set(authHeaders(plainUser, plainToken))
            .send({
                name: 'x', desc: 'x', value: 10, code: 'RBACX', applies_to: 'all', max_user: 1,
                start_date: '2026-01-01T00:00:00.000Z', end_date: '2026-12-31T00:00:00.000Z'
            });
        expect(res.status).toBe(403);
    });

    test('a plain user cannot restock inventory', async () => {
        const res = await request(app).post('/api/v1/inventory/000000000000000000000000/restock')
            .set(authHeaders(plainUser, plainToken)).send({ quantity: 5 });
        expect(res.status).toBe(403);
    });
});

describe('Ownership across shops (and admin bypass)', () => {
    let productId;

    beforeAll(async () => {
        const res = await request(app).post('/api/v1/shop/createProduct').set(authHeaders(shopA, shopAToken))
            .send({
                product_type: 'Mouse', product_name: 'Jest rbac product 2', product_thumb: 'x',
                product_price: 10, product_quantity: 5, product_attributes: { brand: 'x' }
            });
        productId = res.body.metadata._id;
    });

    test('shop C cannot publish shop A\'s product', async () => {
        const res = await request(app).post(`/api/v1/shop/published/${productId}`).set(authHeaders(shopC, shopCToken));
        expect(res.status).toBe(201);
        expect(res.body.metadata).toBeNull(); // not found under shop C's ownership filter
    });

    test('shop C cannot steal ownership of shop A\'s product via update', async () => {
        const res = await request(app).patch(`/api/v1/shop/${productId}`).set(authHeaders(shopC, shopCToken))
            .send({ product_type: 'Mouse', product_price: 999 });
        expect(res.body.metadata).toBeNull();

        const stillOwned = await product.findById(productId).lean();
        expect(stillOwned.product_shop).toBe(shopA.userName);
        expect(stillOwned.product_price).toBe(10);
    });

    test('shop A can publish its own product', async () => {
        const res = await request(app).post(`/api/v1/shop/published/${productId}`).set(authHeaders(shopA, shopAToken));
        expect(res.status).toBe(201);
        expect(res.body.metadata.isPublished).toBe(true);
    });

    test('admin can update a product it does not own', async () => {
        const res = await request(app).patch(`/api/v1/shop/${productId}`).set(authHeaders(bootstrapUser, adminToken))
            .send({ product_type: 'Mouse', product_price: 500 });
        expect(res.body.metadata).not.toBeNull();
        expect(res.body.metadata.product_price).toBe(500);
    });
});
