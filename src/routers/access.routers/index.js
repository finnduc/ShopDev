const express = require('express');
const accessController = require('../../controllers/access.controller');
const { authentication, handlerRefreshToken } = require('../../auth/authUtils');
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

/**
 * @openapi
 * /api/v1/user/refresh:
 *   post:
 *     tags: [Access]
 *     summary: Exchange a refresh token for a new access/refresh token pair (rotates the refresh token)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     description: Send the refresh token (not the access token) in the `authorization` header.
 *     responses:
 *       200: { description: New accessToken/refreshToken pair }
 *       401: { description: Missing/invalid/expired refresh token }
 *       403: { description: Refresh token reuse detected - all sessions for this user were revoked }
 */
router.post('/refresh', handlerRefreshToken); // refresh access token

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

/**
 * @openapi
 * /api/v1/user/{userName}/role:
 *   patch:
 *     tags: [Access]
 *     summary: Change a user's role (admin-only, except to bootstrap the very first admin)
 *     security: [{ ApiKeyAuth: [], ClientId: [], BearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: userName
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [role]
 *             properties:
 *               role: { type: string, enum: [user, shop, admin] }
 *     responses:
 *       200: { description: Role updated; the target user's sessions are revoked }
 *       403: { description: Caller is not an admin (and an admin already exists) }
 */
router.patch('/:userName/role', validate(accessValidation.updateRole), asyncHandler(accessController.updateUserRole));

module.exports = router;