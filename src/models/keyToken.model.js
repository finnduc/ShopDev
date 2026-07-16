const { model , Schema } = require('mongoose') ;

const DOCUMENTT_NAME = 'Key';
const COLLECTION_NAME = 'Keys';

var keyTokenSchema = new Schema({
    user: {
        type: Schema.Types.String,
        required: true,
        ref: 'User'
    },
    publicKey: {
        type: String,
        required: true
    },
    privateKey: {
        type: String,
        required: true
    },
    refreshTokensUsed: {
        type: Array,
        default: []
    },
    refreshToken: {
        type: String,
        required: true
    }
} , {
    timestamps: true,
    collection: COLLECTION_NAME
});

module.exports = model( DOCUMENTT_NAME , keyTokenSchema );

