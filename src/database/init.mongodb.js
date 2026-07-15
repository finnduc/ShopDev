const mongoose = require('mongoose');
const { countConnect } = require('../helpers/check.connect.mongodb');
const {db: { host, port, name }} = require('../configs/config.mongodb');
const logger = require('../helpers/logger');

const connectString = process.env.MONGO_URI || `mongodb://${host}:${port}/${name}`;

class Database {
    constructor() {
        this.connect();
    }

    connect (type = 'mongodb') {
        if (!process.env.NODE_ENV || process.env.NODE_ENV === 'dev') {
            mongoose.set('debug', { color: true });
        }

        mongoose.connect(connectString , {
            maxPoolSize: 50
        }).then(() => logger.info(`Connected MongoDB success: ${connectString}`))
        .catch(err => logger.error(`Error connecting to MongoDB: ${err.message}`));
    }

    static getInstance() {
        if (!Database.instance) {
            Database.instance = new Database();
        }
        return Database.instance;
    }
};

const instanceMongodb = Database.getInstance();
module.exports = instanceMongodb;