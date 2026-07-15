process.env.NODE_ENV = 'test';
process.env.DB_NAME = 'shopDEV_test';
require('dotenv').config();

const request = require('supertest');
const mongoose = require('mongoose');
const redisClient = require('../src/helpers/redis');
const app = require('../src/app');
const apiKeyModel = require('../src/models/apiKey.model');
const userModel = require('../src/models/user.model');

const API_KEY = 'test-api-key-for-jest';
const testUser = {
    userName: 'jestuser1',
    email: 'jestuser1@example.com',
    password: 'jestpass123'
};

beforeAll(async () => {
    await mongoose.connection.asPromise();
    await apiKeyModel.deleteMany({ key: API_KEY });
    await apiKeyModel.create({ key: API_KEY, permissions: ['0000'], status: true });
    await userModel.deleteMany({ email: testUser.email });
});

afterAll(async () => {
    await userModel.deleteMany({ email: testUser.email });
    await apiKeyModel.deleteMany({ key: API_KEY });
    await mongoose.connection.close();
    await redisClient.quit();
});

describe('GET /health', () => {
    test('returns ok when DB is connected', async () => {
        const res = await request(app).get('/health');
        expect(res.status).toBe(200);
        expect(res.body.status).toBe('ok');
    });
});

describe('Access API', () => {
    test('rejects requests without x-api-key', async () => {
        const res = await request(app)
            .post('/api/v1/user/login')
            .send({ userNameOrEmail: testUser.email, password: testUser.password });

        expect(res.status).toBe(403);
    });

    test('POST /signup - invalid input returns 400', async () => {
        const res = await request(app)
            .post('/api/v1/user/signup')
            .set('x-api-key', API_KEY)
            .send({ userName: 'a', email: 'not-an-email', password: '123' });

        expect(res.status).toBe(400);
    });

    test('POST /signup - valid data returns 201', async () => {
        const res = await request(app)
            .post('/api/v1/user/signup')
            .set('x-api-key', API_KEY)
            .send(testUser);

        expect(res.status).toBe(201);
        expect(res.body.metadata.userName).toBe(testUser.userName);
    });

    test('POST /signup - duplicate email returns 400', async () => {
        const res = await request(app)
            .post('/api/v1/user/signup')
            .set('x-api-key', API_KEY)
            .send(testUser);

        expect(res.status).toBe(400);
    });

    test('POST /login - correct credentials returns 200 with tokens', async () => {
        const res = await request(app)
            .post('/api/v1/user/login')
            .set('x-api-key', API_KEY)
            .send({ userNameOrEmail: testUser.email, password: testUser.password });

        expect(res.status).toBe(200);
        expect(res.body.tokens.accessToken).toBeDefined();
        expect(res.body.tokens.refreshToken).toBeDefined();
    });

    test('POST /login - wrong password returns 400', async () => {
        const res = await request(app)
            .post('/api/v1/user/login')
            .set('x-api-key', API_KEY)
            .send({ userNameOrEmail: testUser.email, password: 'wrongpassword' });

        expect(res.status).toBe(400);
    });

    test('POST /login - non-existent user returns 400', async () => {
        const res = await request(app)
            .post('/api/v1/user/login')
            .set('x-api-key', API_KEY)
            .send({ userNameOrEmail: 'nobody@example.com', password: 'whatever1' });

        expect(res.status).toBe(400);
    });

    test('GET /login - valid access token returns the userName', async () => {
        const loginRes = await request(app)
            .post('/api/v1/user/login')
            .set('x-api-key', API_KEY)
            .send({ userNameOrEmail: testUser.email, password: testUser.password });

        const { accessToken } = loginRes.body.tokens;

        const res = await request(app)
            .get('/api/v1/user/login')
            .set('x-api-key', API_KEY)
            .set('x-client-id', testUser.userName)
            .set('authorization', accessToken);

        expect(res.status).toBe(200);
        expect(res.body.message).toBe(testUser.userName);
    });

    test('GET /login - missing access token returns 401', async () => {
        const res = await request(app)
            .get('/api/v1/user/login')
            .set('x-api-key', API_KEY)
            .set('x-client-id', testUser.userName);

        expect(res.status).toBe(401);
    });
});
