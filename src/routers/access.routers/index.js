const express = require('express');
const accessController = require('../../controllers/access.controller');
const { authentication } = require('../../auth/authUtils');
const asyncHandler = require('../../helpers/asyncHandle');
const validate = require('../../helpers/validate');
const { authLimiter } = require('../../helpers/rateLimiter');
const accessValidation = require('../../validations/access.validation');
const router = express.Router();

router.use(authLimiter);

/**
 * @openapi
 * /api/v1/user/signup:
 *   post:
 *     tags: [Access]
 *     summary: Register a new user
 *     security: [{ ApiKeyAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userName, email, password]
 *             properties:
 *               userName: { type: string, example: duckim123 }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 6 }
 *     responses:
 *       201: { description: Signup success }
 *       400: { description: Validation error or duplicate email/userName }
 */
router.post('/signup', validate(accessValidation.signUp), asyncHandler( accessController.signUp )); // signup

/**
 * @openapi
 * /api/v1/user/access/{confirmationToken}:
 *   post:
 *     tags: [Access]
 *     summary: Verify a signup with the emailed confirmation code
 *     security: [{ ApiKeyAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: confirmationToken
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [codeVerify]
 *             properties:
 *               codeVerify: { type: string, minLength: 6, maxLength: 6 }
 *     responses:
 *       200: { description: Verify success }
 *       400: { description: Invalid or expired code }
 */
router.post('/access/:confirmationToken', validate(accessValidation.verify), asyncHandler( accessController.verify)); // verify

/**
 * @openapi
 * /api/v1/user/login:
 *   post:
 *     tags: [Access]
 *     summary: Log in with username/email + password
 *     security: [{ ApiKeyAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userNameOrEmail, password]
 *             properties:
 *               userNameOrEmail: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Returns user + accessToken/refreshToken }
 *       400: { description: Invalid credentials }
 */
router.post('/login', validate(accessValidation.login), asyncHandler( accessController.login)); // login

// authentication

router.use(authentication); // authentication

// logout

/**
 * @openapi
 * /api/v1/user/logout:
 *   post:
 *     tags: [Access]
 *     summary: Log out (invalidate the stored refresh token)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     responses:
 *       200: { description: Logout success }
 */
router.post('/logout', asyncHandler(accessController.logout)); // logout

/**
 * @openapi
 * /api/v1/user/login:
 *   get:
 *     tags: [Access]
 *     summary: Return the authenticated user's name (token check)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     responses:
 *       200: { description: Returns the userName }
 *       401: { description: Missing/invalid access token }
 */
router.get('/login', asyncHandler(accessController.finn));


module.exports = router;