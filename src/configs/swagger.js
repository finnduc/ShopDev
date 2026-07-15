const swaggerJsdoc = require('swagger-jsdoc');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'ShopDev API',
            version: '1.0.0',
            description: 'E-commerce backend API (auth, products, cart, orders, discounts).'
        },
        servers: [{ url: '/', description: 'Current server' }],
        components: {
            securitySchemes: {
                ApiKeyAuth: { type: 'apiKey', in: 'header', name: 'x-api-key' },
                ClientId: { type: 'apiKey', in: 'header', name: 'x-client-id' },
                BearerAuth: { type: 'apiKey', in: 'header', name: 'authorization' }
            }
        },
        security: [{ ApiKeyAuth: [] }]
    },
    apis: [
        './src/routers/**/*.js'
    ]
};

module.exports = swaggerJsdoc(options);
