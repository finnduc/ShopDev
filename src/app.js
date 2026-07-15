const compression = require('compression');
const cors = require('cors');
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const { default: helmet } = require('helmet');
const morgan = require('morgan');
const bodyParser = require('body-parser');
const swaggerUi = require('swagger-ui-express');
const { apiLimiter } = require('./helpers/rateLimiter');
const logger = require('./helpers/logger');
const swaggerSpec = require('./configs/swagger');
const redisClient = require('./helpers/redis');

const app = express();

// init middlewares
app.use(morgan('dev', { stream: { write: (msg) => logger.info(msg.trim()) } }));
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' } // allow uploaded images to be loaded from other origins
}));
app.use(compression());
app.use(cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
}));
app.use(bodyParser.json())
app.use(bodyParser.urlencoded({ extended: true }))
app.use(apiLimiter);

// init db
require('./database/init.mongodb');

// serve uploaded product images
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// API docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// health check - no auth required, used by load balancers / uptime monitors
// Redis is not gating: the app degrades gracefully (cache-miss on every read) if it's down.
app.get('/health', (req, res) => {
    const isDbConnected = mongoose.connection.readyState === 1;
    return res.status(isDbConnected ? 200 : 503).json({
        status: isDbConnected ? 'ok' : 'unavailable',
        db: mongoose.STATES[mongoose.connection.readyState],
        cache: redisClient.status === 'ready' ? 'ok' : 'degraded',
        uptime: process.uptime()
    });
});

// init routes
app.use('/', require('./routers/index'));
// handle errors
app.use((req, res, next) => {
    const error = new Error('Not found');
    error.status = 404;
    next(error);
});

app.use((error, req, res, next) => {
    const statusCode = error.status || 500;
    if (statusCode >= 500) {
        logger.error(error.message, { stack: error.stack });
    }
    return res.status(statusCode).json({
        status: 'error',
        code: statusCode,
        message: error.message || 'Internal Server Error',
    });
});

module.exports = app;